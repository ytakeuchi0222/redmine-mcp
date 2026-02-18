#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { getIssueSchema, handleGetIssue } from "./tools/get-issue.js";
import { listIssuesSchema, handleListIssues } from "./tools/list-issues.js";
import { createIssueSchema, handleCreateIssue } from "./tools/create-issue.js";
import { updateIssueSchema, handleUpdateIssue } from "./tools/update-issue.js";

const server = new McpServer({
  name: "redmine-mcp",
  version: "1.0.0",
});

server.registerTool(
  "get_issue",
  { description: "チケット 1 件を取得する", inputSchema: getIssueSchema },
  (args: { issue_id: string | number }) => handleGetIssue(args)
);
server.registerTool(
  "list_issues",
  {
    description:
      "チケット一覧を取得する（project_id, status_id, assigned_to_id, limit, offset で絞り込み可能）",
    inputSchema: listIssuesSchema,
  },
  (args: Parameters<typeof handleListIssues>[0]) => handleListIssues(args)
);
server.registerTool(
  "create_issue",
  { description: "チケットを新規作成する（project_id, subject 必須）", inputSchema: createIssueSchema },
  (args: Parameters<typeof handleCreateIssue>[0]) => handleCreateIssue(args)
);
server.registerTool(
  "update_issue",
  {
    description:
      "チケットを更新する（issue_id 必須。subject, description, status_id, assigned_to_id は任意）",
    inputSchema: updateIssueSchema,
  },
  (args: Parameters<typeof handleUpdateIssue>[0]) => handleUpdateIssue(args)
);

const transport = new StdioServerTransport();
await server.connect(transport);
