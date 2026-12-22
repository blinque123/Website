import { onRequestPost as __api_auth_login_js_onRequestPost } from "C:\\Users\\adone\\Desktop\\Official Website\\functions\\api\\auth\\login.js"
import { onRequestPost as __api_auth_logout_js_onRequestPost } from "C:\\Users\\adone\\Desktop\\Official Website\\functions\\api\\auth\\logout.js"
import { onRequestGet as __api_auth_session_js_onRequestGet } from "C:\\Users\\adone\\Desktop\\Official Website\\functions\\api\\auth\\session.js"
import { onRequestGet as __api_content_js_onRequestGet } from "C:\\Users\\adone\\Desktop\\Official Website\\functions\\api\\content.js"
import { onRequestPut as __api_content_js_onRequestPut } from "C:\\Users\\adone\\Desktop\\Official Website\\functions\\api\\content.js"
import { onRequestGet as __dashboard___path___js_onRequestGet } from "C:\\Users\\adone\\Desktop\\Official Website\\functions\\dashboard\\[[path]].js"

export const routes = [
    {
      routePath: "/api/auth/login",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_login_js_onRequestPost],
    },
  {
      routePath: "/api/auth/logout",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_logout_js_onRequestPost],
    },
  {
      routePath: "/api/auth/session",
      mountPath: "/api/auth",
      method: "GET",
      middlewares: [],
      modules: [__api_auth_session_js_onRequestGet],
    },
  {
      routePath: "/api/content",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_content_js_onRequestGet],
    },
  {
      routePath: "/api/content",
      mountPath: "/api",
      method: "PUT",
      middlewares: [],
      modules: [__api_content_js_onRequestPut],
    },
  {
      routePath: "/dashboard/:path*",
      mountPath: "/dashboard",
      method: "GET",
      middlewares: [],
      modules: [__dashboard___path___js_onRequestGet],
    },
  ]