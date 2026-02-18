import { z } from "zod";
import { loadConfig } from "../config.js";
import { redmineGet } from "../redmine-api.js";
import { success, error } from "../tool-result.js";

export const getIssueSchema = {
  issue_id: z.union([z.string(), z.number()]).describe("取得するチケットの ID"),
};

export async function handleGetIssue(args: { issue_id: string | number }) {
  const cfg = loadConfig();
  if ("error" in cfg) {
    return error(cfg.error);
  }
  const id = String(args.issue_id).trim();
  if (!id || !/^\d+$/.test(id)) {
    return error("issue_id は数値である必要があります");
  }
  const res = await redmineGet(cfg, `issues/${id}.json`);
  if (res.error) {
    return error(res.error);
  }
  const issue = (res.data as { issue?: unknown })?.issue;
  if (issue === undefined) {
    return error("レスポンス形式が不正です");
  }
  return success(JSON.stringify(issue, null, 2));
}
