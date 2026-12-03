import { json } from "./http.js";

const COOKIE_NAME = "__Host-itechcare_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function hashPassword(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

export async function hashToken(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return toBase64(new Uint8Array(digest));
}

export async function createSession(env, username) {
  const random = new Uint8Array(32);
  crypto.getRandomValues(random);
  const token = toBase64(random);
  const tokenHash = await hashToken(token);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, username, expires_at) VALUES (?, ?, ?)",
  ).bind(tokenHash, username, expiresAt).run();
  return {
    token,
    cookie: `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}`,
  };
}

function getCookie(request) {
  const cookies = request.headers.get("Cookie") || "";
  const match = cookies.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  return match ? match[1] : null;
}

export async function getSession(request, env) {
  const token = getCookie(request);
  if (!token) return null;
  const tokenHash = await hashToken(token);
  const row = await env.DB.prepare(
    "SELECT username, expires_at FROM sessions WHERE token_hash = ?",
  ).bind(tokenHash).first();
  if (!row || row.expires_at <= Math.floor(Date.now() / 1000)) {
    if (row) {
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    }
    return null;
  }
  return { username: row.username };
}

export async function requireAdmin(request, env) {
  const session = await getSession(request, env);
  return session || null;
}

export async function destroySession(request, env) {
  const token = getCookie(request);
  if (token) {
    const tokenHash = await hashToken(token);
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
}

export function expiredCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function unauthorized() {
  return json({ error: "Authentication required." }, 401);
}
