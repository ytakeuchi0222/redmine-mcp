# Redmine チケット操作 MCP サーバー 要求定義書

## 1. 目的・背景

### 1.1 目的
Cursor（または Claude Desktop 等）の MCP クライアントから、Redmine のチケットを操作できる MCP サーバーを提供する。

### 1.2 背景
- 既存の my-server はノート機能のみを持つ MCP サーバーである。
- Redmine の REST API を用いて、チャットやエージェントから「チケットの参照・作成・更新」などを自然な会話やツール呼び出しで行いたい。

---

## 2. スコープ

### 2.1 対象とする機能（In scope）
- Redmine サーバーへの接続（API キー認証）
- チケットの**取得**（1件取得・一覧取得。一覧は**ステータス・担当者による絞り込み**に対応）
- チケットの**作成**
- チケットの**更新**（ステータス・担当者・説明などの変更）
- 設定（Redmine URL・API キー）の扱い（設定ファイルで読み込み）

※ リソース・プロンプトは初版では対象外（ツールのみ）。

### 2.2 対象外（Out of scope）※初版
- チケットの削除（Redmine API の仕様・運用に依存するため、必要になった時点で検討）
- Wiki・プロジェクト一覧・ユーザー一覧など、チケット以外の Redmine 機能
- OAuth2 認証（API キーのみを想定）
- 複数 Redmine サーバーへの同時接続

---

## 3. 機能要件

### 3.1 前提条件
- Redmine で「REST による Web サービス」が有効であること。
- 利用者が API アクセスキーを取得していること（個人設定 → API アクセスキー）。
- MCP サーバーから対象 Redmine サーバーへ HTTP/HTTPS でアクセスできること。

### 3.2 設定（決定済み）
- **Redmine のベース URL**  
  例: `https://redmine.example.com`（末尾のスラッシュの有無は実装で正規化してよい）。
- **API キー**  
  認証に使用（機密情報のためコード直書きは不可）。

**設定の持ち方: 設定ファイル（B）、リポジトリ単位**  
- **リポジトリ単位**で利用する想定。利用時はそのリポジトリの `.cursor/mcp.json` に Redmine MCP サーバーを追加する。
- Redmine の URL と API キーは**別の設定ファイル**に記述し、MCP サーバーが起動時に読み込む（API キーを `.cursor/mcp.json` に書くとコミット漏れのリスクがあるため分離する）。
- **設定ファイル**: `.cursor/redmine.json`（リポジトリルートの `.cursor/` 配下）。
- 内容の例: `{ "redmineUrl": "https://...", "apiKey": "..." }`。このファイルは `.gitignore` に追加し、API キーをリポジトリにコミットしないようにする。

### 3.3 ツール（Tools）

| ツール名（案） | 説明 | 主なパラメータ（案） |
|----------------|------|----------------------|
| `get_issue` | チケット 1 件を取得 | `issue_id`（必須） |
| `list_issues` | チケット一覧を取得（フィルタ対応） | `project_id`（任意）、**`status_id`**（任意）、**`assigned_to_id`**（任意）、`limit`（任意）、`offset`（任意）、その他 Redmine の filter に合わせる |

※ **絞り込み**: ステータス・担当者でフィルタする機能を初版に含める。
- **`status_id`**: ステータスで絞り込み。数値（例: `1`）のほか、Redmine では `open`（未完了）/ `closed`（完了）/ `*`（両方）を指定可能。
- **`assigned_to_id`**: 担当者で絞り込み。ユーザー ID（数値）または `me`（API キーに紐づくユーザーに割り当てられたチケット）。
| `create_issue` | チケットを新規作成 | `project_id`（必須）、`subject`（必須）、`description`（任意）、`tracker_id`（任意）、`status_id`（任意）、`priority_id`（任意）、`assigned_to_id`（任意）など |
| `update_issue` | チケットを更新 | `issue_id`（必須）、更新したいフィールド（`subject`、`description`、`status_id`、`assigned_to_id` など） |

※ パラメータ名・必須/任意は Redmine REST API の仕様に合わせて確定する。

### 3.4 リソース（Resources）※初版では対象外
- 初版では**実装しない**（ツールのみで提供）。必要になった時点で検討（例: `redmine://issue/{id}` の Read など）。

### 3.5 プロンプト（Prompts）※初版では対象外
- 初版では**実装しない**。必要になった時点で追加（YAGNI）。

---

## 4. 非機能要件

### 4.1 認証・セキュリティ
- API キーは環境変数または設定ファイルから読み込み、ログやエラーメッセージに含めない。
- 通信は HTTPS を推奨（HTTP は開発・検証用に許容するかは実装方針で決定）。

### 4.2 エラー処理
- Redmine が 4xx/5xx を返した場合、MCP のツール結果としてエラー内容をテキストで返し、クライアント（Cursor）に伝わるようにする。
- ネットワークエラー・タイムアウトも同様にメッセージで返す。

### 4.3 制限
- 一覧取得の `limit` に上限を設けてもよい（例: 最大 100 件）。Redmine の `limit` パラメータと合わせて設計。

---

## 5. 技術的方針（案）

- **言語・ランタイム**: 既存 my-server と同様に TypeScript + Node.js。
- **通信**: Redmine REST API は `fetch` または `node-fetch` で呼び出す（Node 18+ なら `fetch` のみで可）。
- **構成（決定済み）**: **現在の my-server とは別リポジトリ**で、Redmine 専用の MCP サーバーを新規作成する。

---

## 6. 受け入れ条件（概要）

- 上記のツール（`get_issue` / `list_issues` / `create_issue` / `update_issue`）が、指定した Redmine サーバーに対して意図どおり動作すること。
- 設定（URL・API キー）をコードに直書きせずに動作すること。
- プロジェクトのコーディング規約（単一責任・YAGNI・KISS・DRY・ファイル長目安など）に従っていること。

---

## 7. 今後の確認・決定事項

- ~~設定の具体的な形式~~ → **決定: 設定ファイル（B）**
- ~~既存 my-server に統合するか、別リポジトリか~~ → **決定: 別リポジトリで Redmine 専用 MCP サーバーを新規作成**
- ~~リソース・プロンプトを初版に含めるか~~ → **決定: A（ツールのみ）**
- ~~設定ファイルのパス・名前~~ → **決定: リポジトリ単位。`.cursor/redmine.json`。`.cursor/mcp.json` には MCP サーバー登録のみ。**
- ~~設定ファイルの正式なファイル名~~ → **決定: `.cursor/redmine.json`（B）**
- 使用する Redmine のバージョン（API の互換性の目安）。※必須ではない。実装時に Redmine 公式の REST API ドキュメントを参照する。

---

## 参考

- [Redmine REST API (Issues)](https://www.redmine.org/projects/redmine/wiki/rest_issues)
- 認証: ヘッダ `X-Redmine-API-Key: <APIキー>`
- 取得: `GET /issues.json`, `GET /issues/{id}.json`
- 一覧のフィルタ: `status_id`（数値 / `open` / `closed` / `*`）、`assigned_to_id`（数値 / `me`）、`project_id`、`limit`、`offset` など
- 作成: `POST /issues.json`（body: `{ "issue": { ... } }`）
- 更新: `PUT /issues/{id}.json`（body: `{ "issue": { ... } }`）
