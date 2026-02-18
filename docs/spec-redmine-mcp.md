# Redmine チケット操作 MCP サーバー 要件定義書

本ドキュメントは、要求定義書（`requirements-redmine-mcp.md`）を基に、実装・検証可能な形で要件を整理したものである。

---

## 1. 目的・スコープ

### 1.1 目的
Cursor または Claude Desktop 等の MCP クライアントから、Redmine のチケットを操作するための MCP サーバーを提供する。

### 1.2 スコープ
- **対象**: チケットの取得（1件・一覧）、作成、更新。API キー認証。設定ファイルによる接続情報の読み込み。一覧のステータス・担当者による絞り込み。
- **対象外（初版）**: チケット削除、Wiki・プロジェクト一覧等のチケット以外の機能、OAuth2、複数 Redmine 同時接続。MCP のリソース・プロンプトは初版では提供しない。

### 1.3 用語
| 用語 | 説明 |
|------|------|
| MCP | Model Context Protocol。クライアント（Cursor 等）とサーバーが stdio で通信するプロトコル。 |
| ツール | MCP でクライアントから呼び出せる操作。本サーバーでは get_issue / list_issues / create_issue / update_issue を提供する。 |
| リポジトリ単位 | 利用者が開いているワークスペース（リポジトリ）ごとに設定が有効になる単位。 |

---

## 2. 前提条件

- Redmine 側で「REST による Web サービス」が有効であること。
- 利用者が Redmine の API アクセスキーを取得していること（個人設定 → API アクセスキー）。
- MCP サーバーから Redmine サーバーへ HTTP/HTTPS で到達できること。
- 利用者は、当該リポジトリの `.cursor/redmine.json` に Redmine URL と API キーを設定し、`.cursor/mcp.json` に本 MCP サーバーを登録するものとする。

---

## 3. 機能要件

### 3.1 設定の読み込み

| ID | 要件 | 詳細 |
|----|------|------|
| FR-1 | 設定ファイルの読み込み | 起動時に、**カレントディレクトリ（またはワークスペースルート）を基準に** `.cursor/redmine.json` を読み込む。 |
| FR-2 | 設定項目 | 次のキーを持つ JSON を扱う: `redmineUrl`（文字列）、`apiKey`（文字列）。 |
| FR-3 | 設定不正時の扱い | ファイルが存在しない、または必須キーが欠けている場合は、起動時またはツール実行時にエラー内容をクライアントに返す。API キーをログやエラーメッセージに含めない。 |
| FR-4 | URL の正規化 | `redmineUrl` の末尾のスラッシュは実装側で統一してよい（付与・削除のいずれかに正規化する）。 |

### 3.2 ツール: get_issue（チケット 1 件取得）

| ID | 要件 | 詳細 |
|----|------|------|
| FR-5 | ツール名 | `get_issue`。 |
| FR-6 | 入力 | `issue_id`（必須）: 取得するチケットの ID（数値または数値に変換可能な文字列）。 |
| FR-7 | 処理 | Redmine の `GET /issues/{id}.json` を呼び出し、レスポンスの issue を返す。 |
| FR-8 | 出力 | 取得成功時はチケット情報を MCP のツール結果として返す。取得失敗時（404 等）はエラー内容をテキストで返す。 |

### 3.3 ツール: list_issues（チケット一覧取得・絞り込み）

| ID | 要件 | 詳細 |
|----|------|------|
| FR-9 | ツール名 | `list_issues`。 |
| FR-10 | 入力（任意） | `project_id`、`status_id`、`assigned_to_id`、`limit`、`offset` 等。いずれも任意。 |
| FR-11 | status_id | 指定時、Redmine の `status_id` パラメータにそのまま渡す。数値、または `open` / `closed` / `*` を許容する。 |
| FR-12 | assigned_to_id | 指定時、Redmine の `assigned_to_id` パラメータにそのまま渡す。数値（ユーザー ID）または `me` を許容する。 |
| FR-13 | 処理 | Redmine の `GET /issues.json` に上記パラメータを付与して呼び出し、レスポンスの issues を返す。 |
| FR-14 | 制限 | `limit` に上限を設けてよい（推奨: 最大 100 件程度）。未指定時は Redmine のデフォルトに従う。 |
| FR-15 | 出力 | 取得成功時はチケット一覧をツール結果として返す。失敗時はエラー内容をテキストで返す。 |

### 3.4 ツール: create_issue（チケット新規作成）

| ID | 要件 | 詳細 |
|----|------|------|
| FR-16 | ツール名 | `create_issue`。 |
| FR-17 | 入力（必須） | `project_id`、`subject`。 |
| FR-18 | 入力（任意） | `description`、`tracker_id`、`status_id`、`priority_id`、`assigned_to_id` 等（Redmine API の issue 作成パラメータに合わせる）。 |
| FR-19 | 処理 | Redmine の `POST /issues.json` に `{ "issue": { ... } }` を送信する。 |
| FR-20 | 出力 | 作成成功時は作成されたチケット情報を返す。失敗時はエラー内容をテキストで返す。 |

### 3.5 ツール: update_issue（チケット更新）

| ID | 要件 | 詳細 |
|----|------|------|
| FR-21 | ツール名 | `update_issue`。 |
| FR-22 | 入力（必須） | `issue_id`。更新対象のチケット ID。 |
| FR-23 | 入力（任意） | 更新するフィールド（`subject`、`description`、`status_id`、`assigned_to_id` 等）。Redmine API の issue 更新パラメータに合わせる。 |
| FR-24 | 処理 | Redmine の `PUT /issues/{id}.json` に `{ "issue": { ... } }` を送信する。 |
| FR-25 | 出力 | 更新成功時は更新後のチケット情報を返す。失敗時はエラー内容をテキストで返す。 |

### 3.6 認証

| ID | 要件 | 詳細 |
|----|------|------|
| FR-26 | API キー送信 | Redmine への HTTP リクエストにヘッダ `X-Redmine-API-Key: <apiKey>` を付与する。 |

---

## 4. 非機能要件

### 4.1 セキュリティ

| ID | 要件 | 詳細 |
|----|------|------|
| NFR-1 | API キーの扱い | API キーをログ、標準出力、エラーメッセージの本文に含めない。 |
| NFR-2 | 通信 | 本番利用では HTTPS を推奨。HTTP は開発・検証用として許容してよい。 |

### 4.2 エラー処理

| ID | 要件 | 詳細 |
|----|------|------|
| NFR-3 | Redmine エラー | Redmine が 4xx / 5xx を返した場合、MCP のツール結果として HTTP ステータスとエラー内容をテキストで返し、クライアントに伝える。 |
| NFR-4 | ネットワークエラー | 接続失敗・タイムアウト時も、ツール結果としてエラー内容をテキストで返す。 |

### 4.3 技術構成

| ID | 要件 | 詳細 |
|----|------|------|
| NFR-5 | プロジェクト構成 | my-server とは別リポジトリで、Redmine 専用の MCP サーバーとして新規作成する。 |
| NFR-6 | 言語・ランタイム | TypeScript + Node.js。Redmine との通信は `fetch`（Node 18+ を想定）で行う。 |

---

## 5. インターフェース定義

### 5.1 設定ファイル `.cursor/redmine.json`

- **場所**: リポジトリルートの `.cursor/redmine.json`。
- **形式**: JSON。
- **スキーマ（案）**:

```json
{
  "redmineUrl": "https://redmine.example.com",
  "apiKey": "your-api-access-key"
}
```

| キー | 型 | 必須 | 説明 |
|------|-----|------|------|
| redmineUrl | string | はい | Redmine のベース URL（例: `https://redmine.example.com`）。 |
| apiKey | string | はい | Redmine の API アクセスキー。 |

- 本ファイルは `.gitignore` に追加し、リポジトリにコミットしないことを推奨する。

### 5.2 ツール入出力（概要）

- 各ツールの入力は MCP の `CallToolRequest` の `arguments` として渡される。各パラメータの型は文字列または数値でよい（Redmine API に合わせて変換する）。
- 出力は MCP の `CallToolResult` として返す。`content` にテキストまたは構造化された結果を格納する。エラー時は `isError: true` とエラー内容を返す。

（各ツールの詳細な JSON スキーマは実装時に MCP SDK のツール定義に合わせて定義する。）

---

## 6. 受け入れ条件

以下を満たすことを初版の受け入れ条件とする。

1. **設定**: `.cursor/redmine.json` に `redmineUrl` と `apiKey` を設定した状態で、MCP サーバーが起動し、ツールが実行できること。設定ファイルが無い、または不正な場合はエラーが返ること。
2. **get_issue**: 有効な `issue_id` でチケット 1 件が取得できること。存在しない ID の場合はエラーが返ること。
3. **list_issues**: `project_id`、`status_id`、`assigned_to_id`、`limit`、`offset` を指定して一覧が取得できること。絞り込みが Redmine API に正しく反映されること。
4. **create_issue**: 必須項目（`project_id`、`subject`）を指定してチケットが作成できること。
5. **update_issue**: `issue_id` と更新フィールドを指定してチケットが更新できること。
6. **セキュリティ**: API キーがログやエラーメッセージに含まれないこと。
7. **エラー**: Redmine の 4xx/5xx やネットワークエラー時に、クライアントにエラー内容が伝わること。

---

## 7. 参照

- 要求定義書: `docs/requirements-redmine-mcp.md`
- [Redmine REST API (Issues)](https://www.redmine.org/projects/redmine/wiki/rest_issues)
- 認証: `X-Redmine-API-Key`
- 取得: `GET /issues.json`, `GET /issues/{id}.json`
- 作成: `POST /issues.json`
- 更新: `PUT /issues/{id}.json`
