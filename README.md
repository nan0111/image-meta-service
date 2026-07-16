# Image Metadata & Thumbnail Service

## システム概要
画像アップロード、メタデータ(EXIF)抽出、サムネイル自動生成を非同期で行うバックエンドサービスです。

## API仕様
| メソッド | エンドポイント | 機能 |
| :--- | :--- | :--- |
| POST | /images | 画像アップロード (multipart/form-data) |
| GET | /images/:id | 画像情報取得 |
| GET | /images/:id/thumbnail | サムネイル取得 |
| GET | /images/:id/original | オリジナル画像取得 |
| DELETE | /images/:id | 画像削除 |

## 技術スタック
- **Language**: TypeScript (6.0)
- **Runtime**: Node.js v22 LTS
- **Framework**: Express (5.2)
- **Database**: PostgreSQL 16
- **ORM**: Prisma (7.8)
- **Queue/Worker**: Redis, BullMQ (5.79)
- **Sharp**: Image processing (0.35)
- **Proxy**: Nginx
- **Logger**: Pino (10.3)
- **Testing**: Jest (30.4), supertest (7.2)
- **Container**: Docker, Docker Compose
- **CI/CD**: GitHub Actions(ci.yml)

## システム構成

### Docker構成図

```mermaid
graph TD
    Client --> API[Image API]
    API --> MinIO[(MinIO)]
    API --> DB[(PostgreSQL)]
    API --> Redis[(Redis)]
    Redis --> Worker[Worker]
    Worker --> MinIO
    Worker --> DB
```

### 処理フロー

```mermaid
sequenceDiagram
    participant Client
    participant Nginx
    participant API
    participant MinIO
    participant DB
    participant Redis
    participant Worker
    participant Jest/supertest

    Client->>Nginx: "POST /images"
    Nginx->>API: "Forward Request"
    API->>MinIO: "ファイル操作"
    API->>DB: "データ操作"
    API->>Redis: "Add Job"
    API-->>Nginx: "HTTP Response"
    Nginx-->>Client: "HTTPS Response"
    Redis->>Worker: "Process Job"
    Worker->>MinIO: "Download Original"
    Worker->>Worker: "Extract Metadata"
    Worker->>Worker: "Generate Thumbnail"
    Worker->>MinIO: "Upload Thumbnail"
    Worker->>DB: "Update Image Record"

    Note over Jest/supertest, API: "テスト時は supertest が App を直接呼び出し"
    Jest/supertest->>API: "Request"
    API->>DB: "データ操作"
    API->>MinIO: "ファイル操作"
    API->>Redis: "Add Job"
    API-->>Jest/supertest: "Response"

```

### ER図

```mermaid
erDiagram
    Image {
        string id
        string originalKey
        string thumbnailKey
        int width
        int height
        string format
        int size
        string status
        datetime createdAt
        datetime updatedAt
        json metadata
    }
```

## ローカル起動手順 ※ <a href="https://drive.google.com/file/d/1L7QiiKgeXM2xGy3zL_QvFZyV1_uw91J8/view?usp=sharing" target="_blank" rel="noopener noreferrer">🎦動画あり (ローカル起動・テスト)</a>
1. **githubからダウンロード**
   ```bash
   git clone https://github.com/nan0111/image-meta-service.git
   cd image-meta-service
   ```

2. **環境変数の設定**
   `.env.example` を `.env` にコピーし、以下の環境変数を設定してください。
   ```bash
   cp .env.example .env
   ```

3. **コンテナの起動**
   ```bash
   docker compose up --build -d
   ```

## ローカルテスト手順
1. **テスト実行**
   ```bash
   docker compose exec -T api npm test
   ```

## ライセンス
MIT License
