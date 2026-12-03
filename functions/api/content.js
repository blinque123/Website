import { requireAdmin, unauthorized } from "../_shared/auth.js";
import { isSameOrigin, json, readJson } from "../_shared/http.js";

const KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,80}$/;
const MAX_FIELDS = 300;
const MAX_CONTENT_BYTES = 250_000;

function isSafeUrl(value, allowMailAndPhone = false) {
  if (typeof value !== "string" || value.length > 2_048 || /[\u0000-\u0020]/.test(value)) {
    return false;
  }
  if (value.startsWith("//")) return false;
  if (/^https:/i.test(value)) {
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }
  if (allowMailAndPhone && /^(mailto:|tel:)/i.test(value)) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(value) && !value.includes("\\");
}

function validateMap(map, kind) {
  if (!map || typeof map !== "object" || Array.isArray(map)) return false;
  const entries = Object.entries(map);
  if (entries.length > MAX_FIELDS) return false;
  for (const [key, value] of entries) {
    if (!KEY_PATTERN.test(key)) return false;
    if (kind === "text") {
      if (typeof value !== "string" || value.length > 5_000) return false;
      continue;
    }
    if (kind === "images") {
      if (!value || typeof value !== "object" || Array.isArray(value)) return false;
      if (!isSafeUrl(value.url) || (value.alt !== undefined &&
          (typeof value.alt !== "string" || value.alt.length > 300))) return false;
      continue;
    }
    if (!isSafeUrl(value, true)) return false;
  }
  return true;
}

export async function onRequestGet({ env }) {
  const row = await env.DB.prepare("SELECT value FROM content WHERE key = ?")
    .bind("site").first();
  if (!row) return json({ text: {}, images: {}, links: {} });
  try {
    return json(JSON.parse(row.value));
  } catch {
    return json({ error: "Stored site content is invalid." }, 500);
  }
}

export async function onRequestPut({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
  if (!await requireAdmin(request, env)) return unauthorized();
  const body = await readJson(request, MAX_CONTENT_BYTES);
  if (!body || !validateMap(body.text, "text") ||
      !validateMap(body.images, "images") || !validateMap(body.links, "links")) {
    return json({ error: "Content is invalid or exceeds the size limit." }, 400);
  }
  const content = JSON.stringify({ text: body.text, images: body.images, links: body.links });
  if (new TextEncoder().encode(content).byteLength > MAX_CONTENT_BYTES) {
    return json({ error: "Content exceeds the size limit." }, 413);
  }
  await env.DB.prepare(
    "INSERT INTO content (key, value, updated_at) VALUES (?, ?, ?) " +
    "ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
  ).bind("site", content, Math.floor(Date.now() / 1000)).run();
  return json({ saved: true });
}
