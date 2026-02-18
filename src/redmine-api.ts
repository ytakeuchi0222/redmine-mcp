import type { RedmineConfig } from "./config.js";

const DEFAULT_TIMEOUT_MS = 30000;

function headers(apiKey: string): HeadersInit {
  return {
    "X-Redmine-API-Key": apiKey,
    "Content-Type": "application/json",
  };
}

function buildUrl(base: string, path: string, params?: Record<string, string | number | undefined>): string {
  const url = new URL(path, base.replace(/\/?$/, "/"));
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== "") {
        url.searchParams.set(k, String(v));
      }
    }
  }
  return url.toString();
}

export async function redmineGet(
  config: RedmineConfig,
  path: string,
  params?: Record<string, string | number | undefined>
): Promise<{ data?: unknown; error?: string }> {
  const url = buildUrl(config.redmineUrl, path, params);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: headers(config.apiKey),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const body = await res.text();
    if (!res.ok) {
      return { error: `HTTP ${res.status}: ${body || res.statusText}` };
    }
    const data = body ? JSON.parse(body) : {};
    return { data };
  } catch (e) {
    const err = e as Error;
    const msg = err.name === "TimeoutError" ? "リクエストがタイムアウトしました" : err.message || "通信エラー";
    return { error: msg };
  }
}

export async function redminePost(
  config: RedmineConfig,
  path: string,
  body: unknown
): Promise<{ data?: unknown; error?: string }> {
  const url = buildUrl(config.redmineUrl, path);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: headers(config.apiKey),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const text = await res.text();
    if (!res.ok) {
      return { error: `HTTP ${res.status}: ${text || res.statusText}` };
    }
    const data = text ? JSON.parse(text) : {};
    return { data };
  } catch (e) {
    const err = e as Error;
    const msg = err.name === "TimeoutError" ? "リクエストがタイムアウトしました" : err.message || "通信エラー";
    return { error: msg };
  }
}

export async function redminePut(
  config: RedmineConfig,
  path: string,
  body: unknown
): Promise<{ data?: unknown; error?: string }> {
  const url = buildUrl(config.redmineUrl, path);
  try {
    const res = await fetch(url, {
      method: "PUT",
      headers: headers(config.apiKey),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const text = await res.text();
    if (!res.ok) {
      return { error: `HTTP ${res.status}: ${text || res.statusText}` };
    }
  } catch (e) {
    const err = e as Error;
    const msg = err.name === "TimeoutError" ? "リクエストがタイムアウトしました" : err.message || "通信エラー";
    return { error: msg };
  }
  const getRes = await redmineGet(config, path);
  return getRes;
}
