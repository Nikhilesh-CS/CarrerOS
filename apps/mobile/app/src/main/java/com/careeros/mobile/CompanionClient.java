package com.careeros.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.UUID;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/** HTTPS client for the desktop-owned, read-only Career Twin companion service. */
final class CompanionClient {
  static final class Pairing {
    final String endpoint;
    final String fingerprint;
    final String token;
    Pairing(String endpoint, String fingerprint, String token) { this.endpoint = endpoint; this.fingerprint = fingerprint; this.token = token; }
  }

  static final class PairingResult {
    final Pairing pairing;
    final JSONObject snapshot;
    PairingResult(Pairing pairing, JSONObject snapshot) { this.pairing = pairing; this.snapshot = snapshot; }
  }

  private static final String PREFS = "career_companion";
  private static final String KEY_ALIAS = "careeros_mobile_companion_token";
  private static final String DEVICE_ID = "device_id";
  private static final String ENDPOINT = "endpoint";
  private static final String FINGERPRINT = "fingerprint";
  private static final String TOKEN = "token";

  private CompanionClient() { }

  static PairingResult pair(Context context, String endpoint, String code, String fingerprint) throws Exception {
    String normalizedEndpoint = normalizeEndpoint(endpoint);
    String normalizedFingerprint = normalizeFingerprint(fingerprint);
    String normalizedCode = String.valueOf(code).replaceAll("[^A-Za-z0-9]", "").toUpperCase();
    if (normalizedCode.length() != 8) throw new IllegalArgumentException("Enter the eight-character pairing code from the desktop app.");
    JSONObject request = new JSONObject();
    request.put("code", normalizedCode);
    request.put("deviceId", deviceId(context));
    request.put("deviceName", "CareerOS Mobile");
    JSONObject response = request(normalizedEndpoint, "/v1/pair", request, null, normalizedFingerprint);
    String token = response.optString("token");
    if (token.length() < 32) throw new IllegalStateException("The desktop returned an invalid pairing token.");
    JSONObject snapshot = response.optJSONObject("snapshot");
    if (snapshot == null) throw new IllegalStateException("The desktop has no Career Twin snapshot yet.");
    Pairing pairing = new Pairing(normalizedEndpoint, normalizedFingerprint, token);
    save(context, pairing);
    return new PairingResult(pairing, snapshot);
  }

  static JSONObject refresh(Pairing pairing) throws Exception {
    JSONObject response = request(pairing.endpoint, "/v1/snapshot", null, pairing.token, pairing.fingerprint);
    JSONObject snapshot = response.optJSONObject("snapshot");
    if (snapshot == null) throw new IllegalStateException("The desktop returned an invalid Career Twin snapshot.");
    return snapshot;
  }

  static Pairing load(Context context) {
    SharedPreferences preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    String endpoint = preferences.getString(ENDPOINT, null);
    String fingerprint = preferences.getString(FINGERPRINT, null);
    String encryptedToken = preferences.getString(TOKEN, null);
    if (endpoint == null || fingerprint == null || encryptedToken == null) return null;
    try { return new Pairing(endpoint, fingerprint, decryptToken(encryptedToken)); }
    catch (Exception ignored) { disconnect(context); return null; }
  }

  static void disconnect(Context context) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(ENDPOINT).remove(FINGERPRINT).remove(TOKEN).apply();
  }

  private static void save(Context context, Pairing pairing) throws Exception {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(ENDPOINT, pairing.endpoint).putString(FINGERPRINT, pairing.fingerprint).putString(TOKEN, encryptToken(pairing.token)).apply();
  }

  private static String deviceId(Context context) {
    SharedPreferences preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    String existing = preferences.getString(DEVICE_ID, null);
    if (existing != null) return existing;
    String created = UUID.randomUUID().toString().replace("-", "");
    preferences.edit().putString(DEVICE_ID, created).apply();
    return created;
  }

  private static JSONObject request(String endpoint, String route, JSONObject payload, String token, String fingerprint) throws Exception {
    HttpsURLConnection connection = (HttpsURLConnection) new URL(endpoint + route).openConnection();
    connection.setSSLSocketFactory(pinnedSocketFactory(fingerprint));
    // The self-signed desktop certificate is verified by its SHA-256 fingerprint, not its LAN IP address.
    connection.setHostnameVerifier((hostname, session) -> true);
    connection.setConnectTimeout(10000);
    connection.setReadTimeout(10000);
    connection.setRequestProperty("Accept", "application/json");
    if (token != null) connection.setRequestProperty("Authorization", "Bearer " + token);
    if (payload != null) {
      connection.setRequestMethod("POST");
      connection.setDoOutput(true);
      connection.setRequestProperty("Content-Type", "application/json; charset=utf-8");
      byte[] bytes = payload.toString().getBytes(StandardCharsets.UTF_8);
      connection.setFixedLengthStreamingMode(bytes.length);
      try (OutputStream stream = connection.getOutputStream()) { stream.write(bytes); }
    }
    int status = connection.getResponseCode();
    InputStream body = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
    String text = read(body);
    connection.disconnect();
    JSONObject response = text.isEmpty() ? new JSONObject() : new JSONObject(text);
    if (status < 200 || status >= 300) throw new IllegalStateException(response.optString("error", "Desktop request failed (" + status + ")."));
    return response;
  }

  private static String read(InputStream stream) throws Exception {
    if (stream == null) return "";
    try (InputStream input = stream; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
      byte[] buffer = new byte[4096];
      int count;
      while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
      return output.toString(StandardCharsets.UTF_8.name());
    }
  }

  private static String normalizeEndpoint(String endpoint) {
    String normalized = String.valueOf(endpoint).trim().replaceAll("/+$", "");
    try {
      URL url = new URL(normalized);
      if (!"https".equalsIgnoreCase(url.getProtocol()) || url.getHost().isEmpty() || url.getUserInfo() != null || url.getQuery() != null || url.getRef() != null || (!url.getPath().isEmpty() && !"/".equals(url.getPath()))) throw new IllegalArgumentException();
      return normalized;
    } catch (Exception error) {
      throw new IllegalArgumentException("Use the HTTPS desktop URL shown by CareerOS, for example https://192.168.1.10:9777.");
    }
  }

  private static String normalizeFingerprint(String fingerprint) {
    String normalized = String.valueOf(fingerprint).replaceAll("[^A-Fa-f0-9]", "").toUpperCase();
    if (!normalized.matches("[A-F0-9]{64}")) throw new IllegalArgumentException("Enter the 64-character certificate fingerprint shown by the desktop app.");
    return normalized;
  }

  private static SSLSocketFactory pinnedSocketFactory(final String expectedFingerprint) throws Exception {
    TrustManager[] trustManagers = new TrustManager[] { new X509TrustManager() {
      @Override public void checkClientTrusted(X509Certificate[] chain, String authType) throws CertificateException { throw new CertificateException("Client certificates are not used."); }
      @Override public void checkServerTrusted(X509Certificate[] chain, String authType) throws CertificateException {
        if (chain == null || chain.length == 0) throw new CertificateException("Desktop certificate is missing.");
        try {
          byte[] digest = MessageDigest.getInstance("SHA-256").digest(chain[0].getEncoded());
          String actual = toHex(digest);
          if (!MessageDigest.isEqual(actual.getBytes(StandardCharsets.US_ASCII), expectedFingerprint.getBytes(StandardCharsets.US_ASCII))) throw new CertificateException("Desktop certificate fingerprint does not match.");
        } catch (CertificateException error) { throw error; }
        catch (Exception error) { throw new CertificateException("Could not verify the desktop certificate.", error); }
      }
      @Override public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
    } };
    SSLContext context = SSLContext.getInstance("TLS");
    context.init(null, trustManagers, new SecureRandom());
    return context.getSocketFactory();
  }

  private static String toHex(byte[] bytes) {
    StringBuilder value = new StringBuilder(bytes.length * 2);
    for (byte item : bytes) value.append(String.format("%02X", item));
    return value.toString();
  }

  private static SecretKey tokenKey() throws Exception {
    KeyStore keyStore = KeyStore.getInstance("AndroidKeyStore");
    keyStore.load(null);
    if (keyStore.containsAlias(KEY_ALIAS)) return ((KeyStore.SecretKeyEntry) keyStore.getEntry(KEY_ALIAS, null)).getSecretKey();
    KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
    generator.init(new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
    return generator.generateKey();
  }

  private static String encryptToken(String token) throws Exception {
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, tokenKey());
    return Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + "." + Base64.encodeToString(cipher.doFinal(token.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
  }

  private static String decryptToken(String encoded) throws Exception {
    String[] parts = encoded.split("\\.");
    if (parts.length != 2) throw new IllegalStateException("Stored mobile pairing token is invalid.");
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.DECRYPT_MODE, tokenKey(), new javax.crypto.spec.GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
    return new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
  }
}
