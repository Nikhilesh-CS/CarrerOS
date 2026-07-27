const crypto = require("crypto");
const fs = require("fs");
const https = require("https");
const os = require("os");
const path = require("path");
const selfsigned = require("selfsigned");

const SERVICE_PORT = 9777;
const MAX_JSON_BYTES = 64 * 1024;
const PAIRING_LIFETIME_MS = 10 * 60 * 1000;

function writePrivateFile(file, value) {
  fs.writeFileSync(file, value, { encoding: "utf8", mode: 0o600 });
}

function json(response, statusCode, value) {
  const body = JSON.stringify(value);
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body)
  });
  response.end(body);
}

function normalizeFingerprint(value) {
  return String(value ?? "").replace(/[^a-fA-F0-9]/g, "").toUpperCase();
}

function selectLanAddress() {
  const addresses = Object.values(os.networkInterfaces()).flat().filter((entry) => entry && entry.family === "IPv4" && !entry.internal);
  const privateAddress = addresses.find((entry) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address));
  return (privateAddress ?? addresses[0])?.address;
}

function createPairingCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = crypto.randomBytes(8);
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join("").replace(/(.{4})/g, "$1-").replace(/-$/, "");
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_JSON_BYTES) {
        reject(new Error("Request payload is too large."));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(new Error("Request body must be valid JSON.")); }
    });
    request.on("error", reject);
  });
}

class CompanionServer {
  constructor({ userData, safeStorage }) {
    this.userData = userData;
    this.safeStorage = safeStorage;
    this.server = undefined;
    this.snapshot = undefined;
    this.pairing = undefined;
    this.tls = undefined;
    this.devices = new Map();
    this.devicesLoaded = false;
  }

  privateFile(name) {
    return path.join(this.userData, name);
  }

  readEncrypted(name, fallback) {
    try {
      const encoded = fs.readFileSync(this.privateFile(name), "utf8");
      return JSON.parse(this.safeStorage.decryptString(Buffer.from(encoded, "base64")));
    } catch {
      return fallback;
    }
  }

  writeEncrypted(name, value) {
    const encoded = this.safeStorage.encryptString(JSON.stringify(value)).toString("base64");
    writePrivateFile(this.privateFile(name), encoded);
  }

  async loadTls() {
    if (this.tls) return this.tls;
    if (!this.safeStorage.isEncryptionAvailable()) throw new Error("Desktop encryption is unavailable, so mobile pairing cannot start.");
    const existing = this.readEncrypted("companion-tls.enc.json", undefined);
    if (existing?.key && existing?.cert) {
      this.tls = existing;
      return this.tls;
    }
    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 5);
    const generated = await selfsigned.generate([{ name: "commonName", value: "careeros.local" }], {
      keyType: "ec",
      curve: "P-256",
      algorithm: "sha256",
      notAfterDate: expires,
      extensions: [
        { name: "basicConstraints", cA: false, critical: true },
        { name: "keyUsage", digitalSignature: true, keyEncipherment: true, critical: true },
        { name: "extKeyUsage", serverAuth: true },
        { name: "subjectAltName", altNames: [{ type: 2, value: "careeros.local" }, { type: 2, value: "localhost" }, { type: 7, ip: "127.0.0.1" }] }
      ]
    });
    this.tls = { key: generated.private, cert: generated.cert };
    this.writeEncrypted("companion-tls.enc.json", this.tls);
    return this.tls;
  }

  loadDevices() {
    if (this.devicesLoaded) return;
    const saved = this.readEncrypted("companion-devices.enc.json", []);
    this.devices = new Map(Array.isArray(saved) ? saved.filter((entry) => entry?.id && entry?.token).map((entry) => [entry.token, entry]) : []);
    this.devicesLoaded = true;
  }

  saveDevices() {
    this.writeEncrypted("companion-devices.enc.json", Array.from(this.devices.values()));
  }

  async ensureListening() {
    if (this.server?.listening) return;
    const tls = await this.loadTls();
    this.loadDevices();
    this.server = https.createServer({ key: tls.key, cert: tls.cert, minVersion: "TLSv1.2" }, (request, response) => {
      this.handle(request, response).catch(() => json(response, 400, { error: "Invalid companion request." }));
    });
    await new Promise((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(SERVICE_PORT, "0.0.0.0", () => { this.server.off("error", reject); resolve(); });
    }).catch((error) => {
      this.server?.close();
      this.server = undefined;
      if (error?.code === "EADDRINUSE") throw new Error(`Companion port ${SERVICE_PORT} is already in use.`);
      throw error;
    });
  }

  publicStatus() {
    const fingerprint = this.tls ? crypto.createHash("sha256").update(new crypto.X509Certificate(this.tls.cert).raw).digest("hex").toUpperCase() : undefined;
    const pairingActive = Boolean(this.pairing && this.pairing.expiresAt > Date.now());
    return {
      running: Boolean(this.server?.listening),
      url: selectLanAddress() ? `https://${selectLanAddress()}:${SERVICE_PORT}` : undefined,
      fingerprint,
      pairingCode: pairingActive ? this.pairing.code : undefined,
      pairingExpiresAt: pairingActive ? new Date(this.pairing.expiresAt).toISOString() : undefined,
      pairedDeviceCount: this.devices.size
    };
  }

  async beginPairing(snapshot) {
    this.updateSnapshot(snapshot);
    await this.ensureListening();
    this.pairing = { code: createPairingCode(), expiresAt: Date.now() + PAIRING_LIFETIME_MS };
    return this.publicStatus();
  }

  updateSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object") throw new Error("A valid companion snapshot is required.");
    this.snapshot = JSON.parse(JSON.stringify(snapshot));
    return this.publicStatus();
  }

  async publish(snapshot) {
    this.updateSnapshot(snapshot);
    if (fs.existsSync(this.privateFile("companion-devices.enc.json"))) await this.ensureListening();
    return this.publicStatus();
  }

  async restore() {
    if (fs.existsSync(this.privateFile("companion-devices.enc.json")) && fs.existsSync(this.privateFile("companion-tls.enc.json"))) await this.ensureListening();
    return this.publicStatus();
  }

  clearDevices() {
    this.devices.clear();
    this.saveDevices();
    return this.publicStatus();
  }

  authorizedDevice(request) {
    const match = /^Bearer\s+(.+)$/i.exec(String(request.headers.authorization ?? ""));
    const device = match ? this.devices.get(match[1]) : undefined;
    if (device) {
      device.lastSeenAt = new Date().toISOString();
      this.saveDevices();
    }
    return device;
  }

  async handle(request, response) {
    const url = new URL(request.url, "https://careeros.local");
    if (request.method === "POST" && url.pathname === "/v1/pair") {
      const body = await readJson(request);
      const pairing = this.pairing;
      const code = String(body.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      const expected = pairing?.code.replace(/-/g, "") ?? "";
      const deviceId = String(body.deviceId ?? "");
      if (!pairing || pairing.expiresAt <= Date.now() || !safeEqual(code, expected) || !/^[A-Za-z0-9_-]{16,128}$/.test(deviceId)) {
        return json(response, 401, { error: "Pairing code is invalid or has expired." });
      }
      if (!this.snapshot) return json(response, 503, { error: "The desktop career snapshot is not ready yet." });
      for (const [token, device] of this.devices) if (device.id === deviceId) this.devices.delete(token);
      const token = crypto.randomBytes(32).toString("base64url");
      this.devices.set(token, { id: deviceId, name: String(body.deviceName ?? "CareerOS Mobile").slice(0, 64), token, pairedAt: new Date().toISOString(), lastSeenAt: new Date().toISOString() });
      this.saveDevices();
      this.pairing = undefined;
      return json(response, 201, { token, snapshot: this.snapshot });
    }
    if (request.method === "GET" && url.pathname === "/v1/snapshot") {
      if (!this.authorizedDevice(request)) return json(response, 401, { error: "A paired mobile device is required." });
      if (!this.snapshot) return json(response, 503, { error: "The desktop career snapshot is not ready yet." });
      return json(response, 200, { snapshot: this.snapshot });
    }
    return json(response, 404, { error: "Not found." });
  }

  stop() {
    return new Promise((resolve) => {
      if (!this.server) return resolve();
      this.server.closeAllConnections?.();
      this.server.close(() => resolve());
      this.server = undefined;
    });
  }
}

module.exports = { CompanionServer, SERVICE_PORT, normalizeFingerprint };
