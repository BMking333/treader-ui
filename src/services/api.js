const API_BASE_URL = "https://tread-m1md.onrender.com";

// const API_BASE_URL = "https://apib.cexvo.com";

export const API = API_BASE_URL;

const PRIMARY_KEY = "TOKEN";
const TOKEN_KEYS = [PRIMARY_KEY, "token", "access_token", "admin_token"];

function cleanToken(raw) {
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "string") return parsed;
    if (parsed && typeof parsed === "object") {
      return parsed.access_token || parsed.token || "";
    }
  } catch {}
  return raw;
}

const looksLikeJwt = (v) =>
  typeof v === "string" && v.split(".").length === 3 && v.length > 30;

export function getToken() {
  for (const key of TOKEN_KEYS) {
    const value = cleanToken(localStorage.getItem(key));
    if (value) return value;
  }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !/token/i.test(key)) continue;
      const value = cleanToken(localStorage.getItem(key));
      if (looksLikeJwt(value)) return value;
    }
  } catch {}
  return "";
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(PRIMARY_KEY, token);
  } else {
    clearToken();
  }
}

export function clearToken() {
  TOKEN_KEYS.forEach((key) => localStorage.removeItem(key));
}

let unauthorizedHandler = null;

export function setOn401(callback) {
  unauthorizedHandler = typeof callback === "function" ? callback : null;
}

const PUBLIC_AUTH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-email",
  "/auth/forgot",
  "/auth/reset",
  "/auth/resend-confirm",
];

async function api(path, options = {}) {
  const { method = "GET", body, headers = {}, ...rest } = options;

  const token = getToken();

  const requestHeaders = {
    Accept: "application/json",
    ...headers,
  };

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && body !== null && !isFormData) {
    requestHeaders["Content-Type"] =
      requestHeaders["Content-Type"] || "application/json";
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const config = {
    method: method.toUpperCase(),
    headers: requestHeaders,
    ...rest,
  };

  if (body !== undefined && body !== null) {
    config.body = isFormData
      ? body
      : typeof body === "string"
        ? body
        : JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(
      `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`,
      config
    );
  } catch {
    throw new Error(
      "Unable to connect to the server. Please check your internet connection or try again later."
    );
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";

  if (response.status !== 204) {
    try {
      if (contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = text ? { detail: text } : null;
      }
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      const isPublicAuthCall = PUBLIC_AUTH_PATHS.some((p) =>
        path.startsWith(p)
      );
      if (!isPublicAuthCall) {
        clearToken();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
      }
    }

    const detail =
      data?.detail ||
      data?.message ||
      data?.error ||
      `Request failed (${response.status})`;

    const error = new Error(
      Array.isArray(detail)
        ? detail.map((item) => item.msg || JSON.stringify(item)).join(", ")
        : typeof detail === "string"
          ? detail
          : JSON.stringify(detail)
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

export default api;

export { api };

export const apiGet = (path, options = {}) =>
  api(path, { ...options, method: "GET" });

export const apiPost = (path, body, options = {}) =>
  api(path, { ...options, method: "POST", body });

export const apiPut = (path, body, options = {}) =>
  api(path, { ...options, method: "PUT", body });

export const apiPatch = (path, body, options = {}) =>
  api(path, { ...options, method: "PATCH", body });

export const apiDelete = (path, options = {}) =>
  api(path, { ...options, method: "DELETE" });

export const verifyEmail = (token) => apiPost("/auth/verify-email", { token });
