const { app, BrowserWindow, ipcMain, safeStorage } = require("electron");
const fs = require("fs");
const path = require("path");
const { CompanionServer } = require("./companion-server.cjs");

const allowedCredentialIds = new Set(["github-oauth"]);
let companionServer;

function credentialFile() {
  return path.join(app.getPath("userData"), "credentials.enc.json");
}

function readCredentials() {
  try { return JSON.parse(fs.readFileSync(credentialFile(), "utf8")); } catch { return {}; }
}

function writeCredentials(credentials) {
  fs.writeFileSync(credentialFile(), JSON.stringify(credentials), { encoding: "utf8", mode: 0o600 });
}

function assertCredentialId(id) {
  if (!allowedCredentialIds.has(id)) throw new Error("Credential identifier is not allowed.");
  if (!safeStorage.isEncryptionAvailable()) throw new Error("Operating-system encryption is unavailable on this device.");
}

async function syncGitHubFromStoredCredential() {
  const encoded = readCredentials()["github-oauth"];
  if (!encoded) throw new Error("No encrypted GitHub session was found.");
  const token = safeStorage.decryptString(Buffer.from(encoded, "base64"));
  const repositories = [];
  for (let page = 1; page <= 100; page += 1) { const response = await fetch(`https://api.github.com/user/repos?visibility=public&affiliation=owner&sort=updated&direction=desc&per_page=100&page=${page}`, { headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28" } }); if (!response.ok) throw new Error(`GitHub repository sync failed (${response.status}).`); const batch = await response.json(); repositories.push(...batch); if (batch.length < 100) break; }
  const skills = { TypeScript: ["typescript"], JavaScript: ["javascript"], Python: ["python"], Java: ["java"], Kotlin: ["kotlin"], Go: ["go"], Rust: ["rust"], "C#": ["csharp"], HTML: ["web-development"], CSS: ["web-development"] };
  const now = new Date().toISOString();
  return repositories.filter((repo) => !repo.fork && !repo.archived).map((repo) => ({ id: `github-repository-${repo.id}`, source: "GitHub", externalId: String(repo.id), title: `Published project: ${repo.name}`, category: "project", occurredAt: repo.pushed_at ?? repo.created_at, verification: "verified", evidence: [{ id: `github-repository-url-${repo.id}`, kind: "url", label: repo.full_name, uri: repo.html_url, capturedAt: now }], skills: (skills[repo.language] ?? []).map((skillId) => ({ skillId, confidence: 0.85, contribution: 32 })), metadata: { fullName: repo.full_name, language: repo.language ?? "unknown", visibility: repo.visibility, description: repo.description ?? "" }, createdAt: now }));
}

async function startGitHubDeviceFlow(clientId) { const response = await fetch("https://github.com/login/device/code", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, scope: "read:user" }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error_description ?? "Could not start GitHub authorization."); return { deviceCode: body.device_code, userCode: body.user_code, verificationUri: body.verification_uri, expiresIn: body.expires_in, interval: body.interval ?? 5 }; }
async function completeGitHubDeviceFlow(clientId, device) { const deadline = Date.now() + device.expiresIn * 1000; let interval = device.interval; while (Date.now() < deadline) { await new Promise((resolve) => setTimeout(resolve, interval * 1000)); const response = await fetch("https://github.com/login/oauth/access_token", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, device_code: device.deviceCode, grant_type: "urn:ietf:params:oauth:grant-type:device_code" }) }); const body = await response.json(); if (body.access_token) { const credentials = readCredentials(); credentials["github-oauth"] = safeStorage.encryptString(body.access_token).toString("base64"); writeCredentials(credentials); return syncGitHubFromStoredCredential(); } if (body.error === "authorization_pending") continue; if (body.error === "slow_down") { interval += 5; continue; } throw new Error(body.error_description ?? body.error ?? "GitHub authorization failed."); } throw new Error("GitHub device authorization expired."); }

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1080,
    minHeight: 720,
    backgroundColor: "#09111f",
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(__dirname, "preload.cjs") }
  });
  if (process.env.VITE_DEV_SERVER_URL) window.loadURL(process.env.VITE_DEV_SERVER_URL);
  else window.loadFile(path.join(__dirname, "..", "dist", "index.html"));
}

app.whenReady().then(() => {
  ipcMain.handle("careeros:credential:has", (_event, id) => {
    assertCredentialId(id);
    return Boolean(readCredentials()[id]);
  });
  ipcMain.handle("careeros:credential:put", (_event, id, value) => {
    assertCredentialId(id);
    if (typeof value !== "string" || !value) throw new Error("Credential value is invalid.");
    const credentials = readCredentials();
    credentials[id] = safeStorage.encryptString(value).toString("base64");
    writeCredentials(credentials);
  });
  ipcMain.handle("careeros:credential:delete", (_event, id) => {
    assertCredentialId(id);
    const credentials = readCredentials();
    delete credentials[id];
    writeCredentials(credentials);
  });
  ipcMain.handle("careeros:github:sync", syncGitHubFromStoredCredential);
  ipcMain.handle("careeros:github:start", (_event, clientId) => startGitHubDeviceFlow(clientId));
  ipcMain.handle("careeros:github:complete", (_event, clientId, device) => completeGitHubDeviceFlow(clientId, device));
  companionServer = new CompanionServer({ userData: app.getPath("userData"), safeStorage });
  companionServer.restore().catch(() => undefined);
  ipcMain.handle("careeros:companion:status", () => companionServer.publicStatus());
  ipcMain.handle("careeros:companion:publish", (_event, snapshot) => companionServer.publish(snapshot));
  ipcMain.handle("careeros:companion:pair", (_event, snapshot) => companionServer.beginPairing(snapshot));
  ipcMain.handle("careeros:companion:revoke-all", () => companionServer.clearDevices());
  createWindow();
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("before-quit", () => { companionServer?.stop(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
