# CI/CD cho Node.js backend

Hai GitHub Actions workflow trong `.github/workflows` chỉ chạy khi phần
`backend/nodejs` thay đổi.

## CI

`nodejs-ci.yml` chạy trên pull request và push vào `main`:

1. Cài dependency chính xác từ `package-lock.json`.
2. Kiểm tra cú pháp toàn bộ source JavaScript.
3. Kiểm tra lỗ hổng dependency production mức `high` trở lên.
4. Build Docker image production và gọi `/health` trong container để bắt lỗi
   khởi động/runtime sớm.

## CD

`nodejs-cd.yml` build image và push hai tag lên GitHub Container Registry:

- `ghcr.io/<owner>/<repo>/nodejs-api:<commit-sha>`
- `ghcr.io/<owner>/<repo>/nodejs-api:latest`

Tag commit SHA được dùng để deploy nhằm bảo đảm mỗi bản phát hành là bất biến.

### Bật deploy SSH

Mặc định workflow chỉ publish image. Để tự động deploy, tạo GitHub Environment
`production`, sau đó cấu hình:

Repository/Environment variable:

| Tên | Bắt buộc | Mặc định |
|---|---:|---|
| `ENABLE_SSH_DEPLOY` | Có | Phải đặt thành `true` |
| `DEPLOY_PORT` | Không | `3000` |
| `DEPLOY_ENV_FILE` | Không | `/opt/boilerplate/nodejs.env` |
| `CONTAINER_NAME` | Không | `boilerplate-nodejs` |

Environment secrets:

| Tên | Nội dung |
|---|---|
| `DEPLOY_HOST` | IP hoặc hostname server |
| `DEPLOY_USER` | User SSH có quyền chạy Docker |
| `DEPLOY_SSH_KEY` | Private key Ed25519 |
| `DEPLOY_KNOWN_HOSTS` | Kết quả `ssh-keyscan -H <host>` đã tự xác minh |
| `GHCR_USERNAME` | GitHub username dùng pull package |
| `GHCR_TOKEN` | Fine-grained token có quyền đọc package |

Trên server, tạo file `/opt/boilerplate/nodejs.env` từ
`backend/nodejs/.env.example`. Database, Redis và reverse proxy được giữ ngoài
container ứng dụng để workflow dùng được với Docker Compose, Kubernetes hoặc
dịch vụ managed.

Container chỉ bind vào `127.0.0.1` để đặt sau Nginx/Caddy. Nếu cần public trực
tiếp, chỉnh dòng publish port trong `nodejs-cd.yml`.

## Rollback

Mở một lần chạy CD cũ để lấy tag commit SHA, rồi trên server chạy:

```bash
docker pull ghcr.io/<owner>/<repo>/nodejs-api:<commit-sha>
docker rm -f boilerplate-nodejs
docker run -d --name boilerplate-nodejs --restart unless-stopped \
  --env-file /opt/boilerplate/nodejs.env \
  -p 127.0.0.1:3000:3000 \
  ghcr.io/<owner>/<repo>/nodejs-api:<commit-sha>
```
