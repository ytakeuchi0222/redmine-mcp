import { z } from "zod";
import { loadConfig } from "../config.js";
import { redminePut } from "../redmine-api.js";
import { success, error } from "../tool-result.js";

export const updateIssueSchema = {
  issue_id: z.union([z.string(), z.number()]).describe("更新するチケットの ID（必須）"),
  subject: z.string().optional(),
  description: z.string().optional(),
  status_id: z.union([z.string(), z.number()]).optional(),
  assigned_to_id: z.union([z.string(), z.number()]).optional(),
};

function toNum(v: string | number): number {
  return typeof v === "number" ? v : parseInt(String(v), 10);
}

export async function handleUpdateIssue(args: {
  issue_id: string | number;
  subject?: string;
  description?: string;
  status_id?: string | number;
  assigned_to_id?: string | number;
}) {
  const cfg = loadConfig();
  if ("error" in cfg) {
    return error(cfg.error);
  }
  const id = String(args.issue_id).trim();
  if (!id || !/^\d+$/.test(id)) {
    return error("issue_id は数値である必要があります");
  }
  const issue: Record<string, unknown> = {};
  if (args.subject !== undefined) issue.subject = args.subject;
  if (args.description !== undefined) issue.description = args.description;
  if (args.status_id !== undefined) issue.status_id = toNum(args.status_id);
  if (args.assigned_to_id !== undefined) issue.assigned_to_id = toNum(args.assigned_to_id);
  const res = await redminePut(cfg, `issues/${id}.json`, { issue });
  if (res.error) {
    return error(res.error);
  }
  const updated = (res.data as { issue?: unknown })?.issue;
  if (updated === undefined) {
    return error("レスポンス形式が不正です");
  }
  return success(JSON.stringify(updated, null, 2));
}
