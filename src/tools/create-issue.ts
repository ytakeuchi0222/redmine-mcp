import { z } from "zod";
import { loadConfig } from "../config.js";
import { redminePost } from "../redmine-api.js";
import { success, error } from "../tool-result.js";

export const createIssueSchema = {
  project_id: z.union([z.string(), z.number()]).describe("プロジェクト ID（必須）"),
  subject: z.string().describe("件名（必須）"),
  description: z.string().optional().describe("説明"),
  tracker_id: z.union([z.string(), z.number()]).optional(),
  status_id: z.union([z.string(), z.number()]).optional(),
  priority_id: z.union([z.string(), z.number()]).optional(),
  assigned_to_id: z.union([z.string(), z.number()]).optional(),
};

function toNum(v: string | number): number {
  return typeof v === "number" ? v : parseInt(String(v), 10);
}

export async function handleCreateIssue(args: {
  project_id: string | number;
  subject: string;
  description?: string;
  tracker_id?: string | number;
  status_id?: string | number;
  priority_id?: string | number;
  assigned_to_id?: string | number;
}) {
  const cfg = loadConfig();
  if ("error" in cfg) {
    return error(cfg.error);
  }
  const issue: Record<string, unknown> = {
    project_id: toNum(args.project_id),
    subject: args.subject,
  };
  if (args.description !== undefined) issue.description = args.description;
  if (args.tracker_id !== undefined) issue.tracker_id = toNum(args.tracker_id);
  if (args.status_id !== undefined) issue.status_id = toNum(args.status_id);
  if (args.priority_id !== undefined) issue.priority_id = toNum(args.priority_id);
  if (args.assigned_to_id !== undefined) issue.assigned_to_id = toNum(args.assigned_to_id);
  const res = await redminePost(cfg, "issues.json", { issue });
  if (res.error) {
    return error(res.error);
  }
  const created = (res.data as { issue?: unknown })?.issue;
  if (created === undefined) {
    return error("レスポンス形式が不正です");
  }
  return success(JSON.stringify(created, null, 2));
}
