# VPS Deploy

This setup keeps the frontend and backend as separate containers and plugs both into an existing shared Docker network named `internal_net`.

Your VPS Caddy instance stays in charge of public HTTPS and reverse proxies by Docker service name:

- `/` -> `infinite-assignment-frontend:80`
- `/api/*` -> `infinite-assignment-backend:8000`
- `/docs` -> `infinite-assignment-backend:8000`
- `/redoc` -> `infinite-assignment-backend:8000`
- `/openapi.json` -> `infinite-assignment-backend:8000`
- `/uploads/*` -> `infinite-assignment-backend:8000`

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

## 2. Create or verify the shared Docker network

If your existing Caddy stack already uses `internal_net`, this may already exist. Check once:

```bash
docker network ls | grep internal_net
```

Create it only if missing:

```bash
docker network create internal_net
```

## 3. Point DNS

Point your subdomain to the VPS public IP.

## 4. Run

```bash
docker compose --env-file .env.production up -d --build
```

## 5. Add Caddy reverse proxy

Example Caddy site block:

```caddy
your-subdomain.com {
	handle /api/* {
		reverse_proxy infinite-assignment-backend:8000
	}

	handle /docs* {
		reverse_proxy infinite-assignment-backend:8000
	}

	handle /redoc* {
		reverse_proxy infinite-assignment-backend:8000
	}

	handle /openapi.json {
		reverse_proxy infinite-assignment-backend:8000
	}

	handle /uploads/* {
		reverse_proxy infinite-assignment-backend:8000
	}

	handle {
		reverse_proxy infinite-assignment-frontend:80
	}
}
```

Make sure your Caddy container or service is also attached to `internal_net`, then reload Caddy.

## 6. URLs

- Frontend: `https://your-subdomain.com`
- Backend docs: `https://your-subdomain.com/docs`

## 7. Google OAuth

Update Google OAuth redirect URI to:

```text
https://your-subdomain.com/api/v1/auth/google/callback
```

## Notes

- SQLite data is persisted in the `backend_data` docker volume.
- Uploaded images are persisted in the `backend_uploads` docker volume.
- This compose file does not publish ports directly. Your existing VPS Caddy handles public traffic.
- Container names are fixed so your reverse proxy target stays predictable.
