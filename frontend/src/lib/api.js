import { clearStoredToken, getStoredToken } from "./auth";

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return null;
  }

  return response.json();
}

async function request(path, options = {}) {
  const { method = "GET", token, body, formData } = options;
  const headers = {};
  const accessToken = token || getStoredToken();

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let requestBody = undefined;
  if (formData) {
    requestBody = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`/api/v1${path}`, {
    method,
    headers,
    body: requestBody,
  });

  const payload = await parseResponse(response);
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      clearStoredToken();
    }

    throw new ApiError(
      payload?.error?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.error?.details || null
    );
  }

  return payload?.data ?? null;
}

export const api = {
  register(form) {
    return request("/auth/register", { method: "POST", body: form });
  },
  login(form) {
    return request("/auth/login", { method: "POST", body: form });
  },
  logout(token) {
    return request("/auth/logout", { method: "POST", token });
  },
  getProfile(token) {
    return request("/users/me", { token });
  },
  updateProfile(token, formData) {
    return request("/users/me", { method: "PATCH", token, formData });
  },
  getCoins(token, params) {
    const query = new URLSearchParams();
    if (params.limit) {
      query.set("limit", String(params.limit));
    }
    if (params.search) {
      query.set("search", params.search);
    }
    if (params.quote) {
      query.set("quote", params.quote);
    }
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request(`/coins${suffix}`, { token });
  },
  getCoin(token, symbol) {
    return request(`/coins/${symbol}`, { token });
  },
  getCoinChart(token, symbol, params) {
    const query = new URLSearchParams({
      interval: params.interval,
      limit: String(params.limit),
    });
    return request(`/coins/${symbol}/chart?${query.toString()}`, { token });
  },
  getWeather(token) {
    return request("/weather/places", { token });
  },
};

export function startGoogleLogin() {
  window.location.assign("/api/v1/auth/google/login");
}
