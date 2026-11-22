const BASE = import.meta.env.VITE_API_BASE_URL || "";

export class ApiError extends Error {
  constructor(status, errors) {
    super(`API error ${status}`);
    this.status = status;
    this.errors = errors;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    // credentials: "include" sends the admin login cookie
    res = await fetch(BASE + path, { credentials: "include", ...options });
  } catch {
    throw new ApiError(0, { _form: "network" });
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // response had no JSON body
  }

  if (!res.ok) {
    throw new ApiError(res.status, data?.errors || { _form: "server" });
  }
  return data;
}

function sendJson(method, path, body) {
  return request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getJson(path) {
  return request(path);
}

export function postJson(path, body) {
  return sendJson("POST", path, body);
}

export function patchJson(path, body) {
  return sendJson("PATCH", path, body);
}