# Infinite Assignment API

FastAPI backend for the authentication assignment. It includes email/password auth, Google OAuth, profile editing, photo upload, Binance coin data, chart-ready coin history, and Singapore air-temperature data.

The structure follows the same general style as the Atom skeleton project: `src/core`, `src/db`, `src/middlewares`, `src/exceptions`, and feature modules under `src/modules`. I kept the implementation intentionally direct so it is easy to read and explain.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env-example .env
python -m src.main
```

Open:

- API docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

## Run The UI

The backend stays on `http://127.0.0.1:8000`.

To run the separate frontend app:

```bash
cd frontend
npm install
npm run dev
```

Then open:

- UI app: http://127.0.0.1:5173

The app uses SQLite and creates the database tables automatically on startup.

## Environment

The default `.env-example` works for normal email/password auth.

OAuth is optional for local testing. To enable it, add these values in `.env`:

```bash
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
FRONTEND_APP_URL=http://127.0.0.1:5173
```

Use this callback URL in the Google Cloud dashboard:

- Google: `http://127.0.0.1:8000/api/v1/auth/google/callback`

If Google OAuth credentials are missing, the Google login endpoints return a clear `503` message. Email/password auth still works normally.
After a successful Google sign-in, the backend redirects to `FRONTEND_APP_URL/auth/callback` with the app token in the URL fragment.

## API Endpoints

Auth:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/google/login`
- `GET /api/v1/auth/google/callback`

Profile:

- `GET /api/v1/users/me`
- `PATCH /api/v1/users/me`

Coins and weather:

- `GET /api/v1/coins`
- `GET /api/v1/coins/{symbol}`
- `GET /api/v1/coins/{symbol}/chart`
- `GET /api/v1/weather/places`

## UI Features

- Login and registration screen
- Google OAuth handoff back into the frontend
- Sidebar app shell with separate Coins, Weather, and Profile pages
- Photo upload on the profile update route
- Coin list that opens a dedicated chart/detail route for the selected symbol
- Protected weather places view

## Validation Rules

- `email` must be a valid email address.
- `password` for register and profile update must be at least 8 characters and include at least one uppercase letter, one lowercase letter, one number, and one symbol.
- `photo` can only be changed by uploading an image file on `PATCH /api/v1/users/me`.
- Uploaded profile photos must be image files and must stay within the configured size limit.

## Manual Testing With curl

Register:

```bash
curl.exe -X POST http://127.0.0.1:8000/api/v1/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Dipesh Singh\",\"email\":\"dipesh@example.com\",\"password\":\"Secret@123\"}"
```

Login:

```bash
curl.exe -X POST http://127.0.0.1:8000/api/v1/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"dipesh@example.com\",\"password\":\"Secret@123\"}"
```

Copy the `access_token` from the response. Use it as a bearer token:

```bash
curl.exe http://127.0.0.1:8000/api/v1/users/me ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Update profile:

```bash
curl.exe -X PATCH http://127.0.0.1:8000/api/v1/users/me ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE" ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Dipesh\",\"bio\":\"Backend engineer\",\"phone\":\"9999999999\"}"
```

Upload photo on the same update path:

```bash
curl.exe -X PATCH http://127.0.0.1:8000/api/v1/users/me ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE" ^
  -F "photo=@C:\path\to\photo.jpg"
```

Logout:

```bash
curl.exe -X POST http://127.0.0.1:8000/api/v1/auth/logout ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Coins:

```bash
curl.exe "http://127.0.0.1:8000/api/v1/coins?limit=20&quote=USDT" ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
curl.exe http://127.0.0.1:8000/api/v1/coins/BTCUSDT ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
curl.exe "http://127.0.0.1:8000/api/v1/coins/BTCUSDT/chart?interval=1h&limit=24" ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Weather:

```bash
curl.exe http://127.0.0.1:8000/api/v1/weather/places ^
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## External APIs

The assignment screenshot mentions `https://data.binance.com/api/v3/ticker/24hr`, but that URL returned `404` during implementation. This app uses Binance's public market-data host instead:

- `https://data-api.binance.vision/api/v3/ticker/24hr`
- `https://data-api.binance.vision/api/v3/klines`

Weather data comes from:

- `https://api.data.gov.sg/v1/environment/air-temperature`

## Submission Checklist

- Start the backend with `python -m src.main`.
- Start the frontend with `cd frontend` and `npm run dev`.
- Open the UI at `http://127.0.0.1:5173`.
- Register or log in with email/password.
- Test Google sign-in and verify it returns to the frontend callback page.
- Check profile details, edit profile, and upload a photo.
- Confirm logout clears the session.
- Check `/coins`, `/coins/BTCUSDT`, `/coins/BTCUSDT/chart`, and `/weather/places` from the UI after login.

No automated tests are included in this first version. Manual verification is the intended first pass.
