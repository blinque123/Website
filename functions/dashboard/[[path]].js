import { getSession } from "../_shared/auth.js";

export async function onRequestGet({ request, env }) {
  const session = await getSession(request, env);
  const destination = session ? "/admin/dashboard.html" : "/admin/login.html";
  return new Response(null, {
    status: 302,
    headers: {
      Location: new URL(destination, request.url).href,
      "Cache-Control": "no-store",
    },
  });
}
