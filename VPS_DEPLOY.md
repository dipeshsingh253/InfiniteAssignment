# VPS Deploy

This setup keeps the frontend and backend separate containers, but serves them under the same domain:

- `/` -> frontend
- `/api/*` -> backend
- `/docs` -> backend
- `/redoc` -> backend
- `/openapi.json` -> backend
- `/uploads/*` -> backend

## 1. Prepare env

```bash
cp .env.production.example .env.production
```

Edit:

- `APP_DOMAIN`
- `SECRET_KEY`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `PUBLIC_BASE_URL`
- `FRONTEND_APP_URL`

Use the same public URL for both:

- `PUBLIC_BASE_URL=https://your-subdomain.com`
- `FRONTEND_APP_URL=https://your-subdomain.com`

## 2. Point DNS

Point your subdomain to the VPS public IP.

## 3. Open ports

Allow:

- `80`
- `443`

## 4. Run

```bash
docker compose --env-file .env.production up -d --build
```

## 5. URLs

- Frontend: `https://your-subdomain.com`
- Backend docs: `https://your-subdomain.com/docs`

## 6. Google OAuth

Update Google OAuth redirect URI to:

```text
https://your-subdomain.com/api/v1/auth/google/callback
```

## Notes

- SQLite data is persisted in the `backend_data` docker volume.
- Uploaded images are persisted in the `backend_uploads` docker volume.
- Caddy handles HTTPS automatically when the domain points to the VPS and ports `80/443` are reachable.
