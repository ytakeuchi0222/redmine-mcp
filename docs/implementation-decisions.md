# Redmine MCP サーバー 実装方針

本ドキュメントは、要求定義書・要件定義書に基づく実装において、仕様で明示されていなかった事項について決定した方針を記録するものである。

---

## 1. 設定の読み込み

### 1.1 読み込みタイミング

- **決定**: 起動時には設定を必須とせず、**ツール実行時**に `.cursor/redmine.json` を読み込む。
- 設定ファイルが存在しない、または必須キーが欠けている場合は、そのツールの実行結果としてエラー内容を返す（プロセスは起動したまま）。
- これにより「設定がなくても MCP サーバーは起動する」挙動となり、クライアント側の扱いを単純にできる。

### 1.2 設定ファイルの基準パス

- **決定**: **プロセス起動時のカレントディレクトリ (cwd)** を基準に `.cursor/redmine.json` を探す。
- Cursor から起動する場合は、多くの場合 cwd がワークスペースルートとなる想定。
- MCP の `initialize` で渡される `workspaceFolders` は参照しない（実装を単純にするため）。

### 1.3 フォールバック: ~/.cursor/redmine.json

- **決定**: cwd の `.cursor/redmine.json` が存在しない場合、**`~/.cursor/redmine.json`（ホームディレクトリ）** をフォールバックとして読み込む。
- ワークスペースに設定がある場合は従来どおりそちらを優先し、ホームのファイルは参照しない。
- 両方存在しない場合は「ワークスペースの .cursor/redmine.json と ~/.cursor/redmine.json のどちらも見つかりません」というエラーを返す。
- 複数プロジェクトで同じ Redmine 設定を使う場合、ホームに共通設定を置ける。

---

## 2. ツール list_issues

### 2.1 パラメータ範囲

- **決定**: 初版では次の 5 パラメータに限定する。
  - `project_id`（任意）
  - `status_id`（任意）
  - `assigned_to_id`（任意）
  - `limit`（任意）
  - `offset`（任意）
- `tracker_id` や `priority_id` など、その他の Redmine フィルタは必要になった時点で追加する（YAGNI）。

### 2.2 limit の上限

- **決定**: 一覧取得の `limit` には **最大 100 件** の上限を設け、固定値とする。
- 設定ファイルで変更可能にはしない。

---

## 3. ツール create_issue / update_issue

### 3.1 フィールド範囲

- **決定**: 仕様に列挙したフィールドのみをツールの入力として定義する。
  - create_issue: `project_id`, `subject`（必須）、`description`, `tracker_id`, `status_id`, `priority_id`, `assigned_to_id`（任意）など、仕様で明示したもの。
  - update_issue: `issue_id`（必須）、`subject`, `description`, `status_id`, `assigned_to_id` など、仕様で明示したもの。
- 開始日・期日・カスタムフィールドなど、列挙外のフィールドは初版では対象としない。必要になったら追加する。

### 3.2 update_issue で更新フィールドが空の場合

- **決定**: **許可する**。`issue_id` のみを渡し、subject / status_id 等を一切渡さない呼び出しも許容する。
- Redmine API は 200 で更新後の issue を返すだけであり、実装も単純になる。

---

## 4. 技術構成

### 4.1 MCP SDK

- **決定**: **@modelcontextprotocol/sdk**（公式 MCP TypeScript SDK）を使用する。

### 4.2 Node バージョン

- **決定**: Node.js **18.0.0 以上** を想定する。`package.json` の `engines` に `">=18.0.0"` を記載する。
- Node 18 以降では `fetch` が標準で利用可能なため、Redmine REST API の通信にこれを用いる。

---

## 5. その他（仕様どおりまたは実装任せ）

- **redmineUrl の正規化**: 末尾のスラッシュは実装側でどちらかに統一する（付与または削除）。どちらでもよい。
- **エラー返却**: Redmine の 4xx/5xx やネットワークエラー時は、MCP の `CallToolResult` の仕様（`isError: true` とエラー内容）に合わせて返す。
- **HTTP/HTTPS**: 本番では HTTPS 推奨。HTTP は開発・検証用に許容する（NFR-2 どおり）。

---

## 参照

- 要求定義書: [requirements-redmine-mcp.md](requirements-redmine-mcp.md)
- 要件定義書: [spec-redmine-mcp.md](spec-redmine-mcp.md)
