import { constantTimeEqual, createSessionCookie, jsonResponse } from "../../../_utils/session.js";

export async function onRequestPost({ request, env }) {
  if (!env.VISITOR_PASSWORD || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    return jsonResponse({ authenticated: false, message: "Secure access is not configured yet." }, 503);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ authenticated: false, message: "Please enter the password and try again." }, 400);
  }
  if (!body || typeof body.password !== "string" || body.password.length < 1 || body.password.length > 256) {
    return jsonResponse({ authenticated: false, message: "Please enter the password and try again." }, 400);
  }
  if (!constantTimeEqual(body.password, env.VISITOR_PASSWORD)) {
    return jsonResponse({ authenticated: false, message: "That password could not unlock the surprise. Please try again." }, 401);
  }
  try {
    const cookie = await createSessionCookie(env);
    return jsonResponse({ authenticated: true }, 200, { "Set-Cookie": cookie });
  } catch {
    return jsonResponse({ authenticated: false, message: "Secure access is not configured correctly yet." }, 503);
  }
}
