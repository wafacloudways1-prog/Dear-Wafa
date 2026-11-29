import { hasValidSession, jsonResponse } from "../../../_utils/session.js";

export async function onRequestGet({ request, env }) {
  const authenticated = await hasValidSession(request, env);
  return jsonResponse({ authenticated });
}
