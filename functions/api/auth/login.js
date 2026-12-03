import { createSession, hashPassword, constantTimeEqual } from "../../_shared/auth.js";
import { isSameOrigin, json, readJson } from "../../_shared/http.js";

const ITERATIONS = 210_000;

function fromBase64(value) {
  try {
    return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
  } catch {
    return new Uint8Array();
  }
}

async function hashIp(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

export async function onRequestPost({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
  const body = await readJson(request, 8_000);
  if (!body || typeof body.username !== "string" || typeof body.password !== "string") {
    return json({ error: "Enter a valid username and password." }, 400);
  }

  const username = body.username.trim();
  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(username) || body.password.length > 256) {
    return json({ error: "Invalid username or password." }, 401);
  }

  const ipHash = await hashIp(request);
  const now = Math.floor(Date.now() / 1000);
  const throttle = await env.DB.prepare(
    "SELECT locked_until FROM login_attempts WHERE ip_hash = ?",
  ).bind(ipHash).first();
  if (throttle?.locked_until > now) {
    return json(
      { error: "Too many sign-in attempts. Try again in 15 minutes." },
      429,
      { "Retry-After": String(throttle.locked_until - now) },
    );
  }
  await env.DB.prepare(
    "DELETE FROM login_attempts WHERE window_started_at <= ? AND locked_until <= ?",
  ).bind(now - 15 * 60, now).run();

  const account = await env.DB.prepare(
    "SELECT username, password_hash, password_salt, iterations FROM admins WHERE username = ?",
  ).bind(username).first();
  if (!account || !Number.isInteger(account.iterations) ||
      account.iterations < ITERATIONS || account.iterations > 1_000_000) {
    await recordFailedAttempt(env, ipHash, now);
    return json({ error: "Invalid username or password." }, 401);
  }

  const actual = await hashPassword(
    body.password,
    fromBase64(account.password_salt),
    account.iterations,
  );
  if (!constantTimeEqual(actual, fromBase64(account.password_hash))) {
    await recordFailedAttempt(env, ipHash, now);
    return json({ error: "Invalid username or password." }, 401);
  }

  const session = await createSession(env, account.username);
  await env.DB.prepare("DELETE FROM login_attempts WHERE ip_hash = ?").bind(ipHash).run();
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now).run();
  return json(
    { authenticated: true },
    200,
    { "Set-Cookie": session.cookie },
  );
}

async function recordFailedAttempt(env, ipHash, now) {
  const resetBefore = now - 15 * 60;
  await env.DB.prepare(
    "INSERT INTO login_attempts (ip_hash, attempts, window_started_at, locked_until) " +
    "VALUES (?, 1, ?, 0) ON CONFLICT(ip_hash) DO UPDATE SET " +
    "attempts = CASE WHEN login_attempts.window_started_at <= ? THEN 1 " +
    "ELSE login_attempts.attempts + 1 END, " +
    "window_started_at = CASE WHEN login_attempts.window_started_at <= ? THEN ? " +
    "ELSE login_attempts.window_started_at END, " +
    "locked_until = CASE WHEN (CASE WHEN login_attempts.window_started_at <= ? THEN 1 " +
    "ELSE login_attempts.attempts + 1 END) >= 10 THEN ? ELSE login_attempts.locked_until END",
  ).bind(ipHash, now, resetBefore, resetBefore, now, resetBefore, now + 15 * 60).run();
}
