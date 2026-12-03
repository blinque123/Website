import { destroySession, expiredCookie } from "../../_shared/auth.js";
import { isSameOrigin, json } from "../../_shared/http.js";

export async function onRequestPost({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: "Invalid request origin." }, 403);
  await destroySession(request, env);
  return json({ authenticated: false }, 200, { "Set-Cookie": expiredCookie() });
}
