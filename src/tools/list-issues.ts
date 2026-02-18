import { z } from "zod";
import { loadConfig } from "../config.js";
import { redmineGet } from "../redmine-api.js";
import { success, error } from "../tool-result.js";

const LIST_LIMIT_MAX = 100;

export const listIssuesSchema = {
  project_id: z.union([z.string(), z.number()]).optional().describe("プロジェクト ID"),
  status_id: z.union([z.string(), z.number()]).optional().describe("ステータス ID (数値 / open / closed / *)"),
  assigned_to_id: z.union([z.string(), z.number()]).optional().describe("担当者 ID (数値 / me)"),
  limit: z.union([z.string(), z.number()]).optional().describe("取得件数（最大 100）"),
  offset: z.union([z.string(), z.number()]).optional().describe("オフセット"),
};

function toNum(v: string | number | undefined): number | undefined {
  if (v === undefined) return undefined;
  const n = typeof v === "number" ? v : parseInt(String(v), 10);
  return Number.isNaN(n) ? undefined : n;
}

export async function handleListIssues(args: {
  project_id?: string | number;
  status_id?: string | number;
  assigned_to_id?: string | number;
  limit?: string | number;
  offset?: string | number;
}) {
  const cfg = loadConfig();
  if ("error" in cfg) {
    return error(cfg.error);
  }
  const params: Record<string, string | number> = {};
  if (args.project_id !== undefined) params.project_id = args.project_id;
  if (args.status_id !== undefined) params.status_id = args.status_id;
  if (args.assigned_to_id !== undefined) params.assigned_to_id = args.assigned_to_id;
  const limitRaw = toNum(args.limit);
  if (limitRaw !== undefined) {
    params.limit = Math.min(Math.max(1, limitRaw), LIST_LIMIT_MAX);
  }
  if (args.offset !== undefined) params.offset = toNum(args.offset) ?? 0;
  const res = await redmineGet(cfg, "issues.json", params);
  if (res.error) {
    return error(res.error);
  }
  const issues = (res.data as { issues?: unknown[] })?.issues ?? [];
  return success(JSON.stringify(issues, null, 2));
}
