import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface RedmineConfig {
  redmineUrl: string;
  apiKey: string;
}

const REQUIRED_KEYS = ["redmineUrl", "apiKey"] as const;

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export function loadConfig(): RedmineConfig | { error: string } {
  const configPath = join(process.cwd(), ".cursor", "redmine.json");
  let raw: string;
  try {
    raw = readFileSync(configPath, "utf-8");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return { error: "設定ファイルが見つかりません: .cursor/redmine.json" };
    }
    return { error: "設定ファイルの読み込みに失敗しました" };
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { error: "設定ファイルの JSON が不正です" };
  }
  if (data === null || typeof data !== "object") {
    return { error: "設定はオブジェクトである必要があります" };
  }
  const obj = data as Record<string, unknown>;
  for (const key of REQUIRED_KEYS) {
    if (obj[key] === undefined || obj[key] === null) {
      return { error: `設定に必須キーがありません: ${key}` };
    }
    if (typeof obj[key] !== "string") {
      return { error: `設定の ${key} は文字列である必要があります` };
    }
  }
  const redmineUrl = normalizeUrl(obj.redmineUrl as string);
  const apiKey = obj.apiKey as string;
  if (!redmineUrl) {
    return { error: "redmineUrl を指定してください" };
  }
  return { redmineUrl, apiKey };
}
