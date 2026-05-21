# Frontend UI

This is a small React + Vite client for the FastAPI backend.

## Run

```bash
npm install
npm run dev
```

The app expects the FastAPI backend to already be running on `http://127.0.0.1:8000`.

Open `http://127.0.0.1:5173`.

## Routes

- `/login`
- `/auth/callback`
- `/app/coins`
- `/app/coins/:symbol`
- `/app/weather`
- `/app/profile`

Google OAuth starts on the backend and returns to `/auth/callback` with the app token in the URL fragment.
