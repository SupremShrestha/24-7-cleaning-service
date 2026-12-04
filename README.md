# 24/7 All in One Cleaning Service Nepal

A bilingual (English and Nepali) cleaning service website with an online booking form and a private admin console for managing booking requests. The React frontend is served by a Flask API in production and uses PostgreSQL for services, service areas, bookings, and admin accounts.

## What the project includes

- Public home page with service, how-it-works, and contact sections.
- English and Nepali interface text, with the selected language remembered in the browser.
- Booking form for Kathmandu Valley municipalities, service type, contact details, requested date, and time of day.
- Cloudflare Turnstile verification and a hidden honeypot field on booking submissions.
- Admin sign-in, booking search and status filters, booking detail and update history.
- Optional Telegram notification when a booking is submitted.
- Docker image that builds the frontend and runs the Flask API and site together.

## Stack and layout

- **Frontend:** React 19, React Router, Vite, Tailwind CSS, and i18next.
- **Backend:** Flask, psycopg 3 connection pool, and Gunicorn.
- **Database:** PostgreSQL. The example connection string is for the Supabase session pooler, but the app uses standard PostgreSQL connections.
- **Deployment:** Multi-stage Docker build; the container listens on port `10000` by default (or the `PORT` environment variable).

```text
backend/
  app/                  Flask app, database, security helpers, and API routes
    routes/             Public and admin API endpoints
  migrations/           Ordered PostgreSQL schema and seed migrations
  .env.example          Backend environment variable template
  migrate.py            Applies pending SQL migrations
  create_admin.py       Creates or resets an admin account
  prod_setup.py         Validates a production DB URL, migrates, then creates admin
  wsgi.py               Gunicorn entry point
frontend/
  src/pages/            Home, booking, and admin pages
  src/components/       Shared UI components
  src/locales/          English and Nepali translations
  src/siteConfig.js     Business contact and social details
  .env.example          Frontend environment variable template
Dockerfile              Builds the frontend and Flask production image
```

## Requirements

- Python 3.13 (the version used by the Docker image).
- Node.js 22 and npm (the versions used by the Docker image).
- A PostgreSQL database and a Cloudflare Turnstile site/secret key pair for real booking submissions.

## Run locally

### 1. Configure the backend

From the repository root, create the backend environment file:

```sh
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set:

- `DATABASE_URL` to your PostgreSQL connection string. The sample is a Supabase **Session pooler** URL; replace its project reference and password. URL-encode special characters in a database password.
- `SECRET_KEY` to a long random value. Generate one with:

  ```sh
  python -c "import secrets; print(secrets.token_hex(32))"
  ```

- `FRONTEND_ORIGINS` to the exact origin(s) allowed to use the API. For local development, keep `http://localhost:5173`.
- `TURNSTILE_SECRET_KEY` to the secret half of your Turnstile key pair. The example value is Cloudflare's always-pass test key and is only suitable for development.

The optional `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` enable booking alerts. Leave both empty to disable them.

Install the backend dependencies and prepare the database:

```sh
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python migrate.py
python create_admin.py
```

`create_admin.py` prompts for an email, display name, and password (minimum 12 characters). Running it again for the same email changes the password and reactivates/unlocks that account. Then start Flask in this terminal:

```sh
python -m flask --app wsgi run --debug --port 5000
```

### 2. Configure and run the frontend

In a second terminal from the repository root:

```sh
cp frontend/.env.example frontend/.env
cd frontend
npm ci
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Vite forwards `/api` requests to Flask at `http://localhost:5000`. Keep `VITE_API_BASE_URL` empty for this setup. The example frontend Turnstile site key is also an always-pass test key; use a matching real site key for a public deployment.

## Environment variables

| Variable | Where | Required | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Backend | Yes | PostgreSQL connection string. |
| `SECRET_KEY` | Backend | Yes | Flask session signing key; the app requires at least 32 characters. |
| `FRONTEND_ORIGINS` | Backend | Recommended | Comma-separated exact origins permitted by CORS and admin origin checks. |
| `SESSION_COOKIE_SECURE` | Backend | Production | Set to `1` when the site is served over HTTPS. |
| `SESSION_COOKIE_SAMESITE` | Backend | No | Admin session cookie policy; defaults to `Lax`. |
| `TURNSTILE_SECRET_KEY` | Backend | Booking verification | Private Cloudflare Turnstile key. Pair it with the frontend site key. |
| `TELEGRAM_BOT_TOKEN` | Backend | No | Telegram bot token for asynchronous booking alerts. |
| `TELEGRAM_CHAT_ID` | Backend | No | Destination chat for Telegram alerts. |
| `VITE_TURNSTILE_SITE_KEY` | Frontend | Booking form | Public Turnstile site key, embedded when Vite builds the app. |
| `VITE_API_BASE_URL` | Frontend | No | API base URL; leave empty for Vite proxying locally or same-origin production. |

Frontend `VITE_` variables are embedded in the built JavaScript, so configure them before building. Never put database credentials, Turnstile secrets, or other private keys in frontend variables.

## Database and migrations

Run `python migrate.py` from `backend/` after configuring `DATABASE_URL`. The migration runner records applied filenames in `schema_migrations` and applies new `backend/migrations/*.sql` files in name order, each in a transaction. Existing migrations are not re-applied; add a new numbered SQL file for schema or seed changes.

The migrations create:

- `services` with bilingual service names/descriptions and optional starting prices.
- `municipalities` with the initial Kathmandu Valley service areas.
- `bookings` with customer details, requested schedule, workflow status, and admin-managed schedule and amount.
- `admin_users` and `booking_events` for admin access and an audit trail of booking edits.

Row-level security is enabled on these tables for direct Supabase API access. The Flask application connects directly to PostgreSQL and is expected to use credentials that can access the tables.

## Routes and API

### Browser routes

| Path | Page |
| --- | --- |
| `/` | Public home page |
| `/book` | Booking form |
| `/admin/login` | Admin sign-in |
| `/admin` | Admin booking list |
| `/admin/bookings/:id` | Booking details and editing |

### API routes

| Method and path | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Basic process health check. |
| `GET /api/health/db` | Public | Checks PostgreSQL connectivity. |
| `GET /api/services` | Public | Lists active services in English and Nepali. |
| `GET /api/municipalities` | Public | Lists active service areas. |
| `POST /api/bookings` | Public | Validates and creates a booking request. |
| `POST /api/admin/login` | Public | Starts an admin session. |
| `POST /api/admin/logout` | Public | Clears the current session. |
| `GET /api/admin/me` | Admin session | Returns the signed-in admin. |
| `GET /api/admin/bookings` | Admin session | Lists bookings; accepts `status`, `q`, and `page` query parameters. Status defaults to `pending`; `all` includes every status. |
| `GET /api/admin/bookings/:uuid` | Admin session | Returns one booking and its edit history. |
| `PATCH /api/admin/bookings/:uuid` | Admin session | Updates allowed workflow/scheduling fields and records an audit event. |

API errors use JSON `errors` objects, with field names or `_form` keys. Booking references look like `CLN-XXXXXX`. A successful submission returns the reference; the customer should keep it for follow-up.

## Booking rules and admin workflow

- Public bookings must choose an active service and area and provide a name, phone, address, requested date, and time slot (`morning`, `afternoon`, or `evening`). Email, landmark, and notes are optional.
- Accepted phone formats normalize to a Nepali mobile number (`98XXXXXXXX`, `97XXXXXXXX`, or `96XXXXXXXX`) or Kathmandu Valley landline (`01XXXXXXX`); a `+977` prefix is accepted.
- Requested dates must be today through 90 days ahead in Nepal time. A phone number is limited to three booking requests in a rolling 24-hour period.
- The admin workflow supports `pending`, `confirmed`, `in_progress`, `completed`, `cancelled`, and `rejected`. Confirmed, in-progress, and completed bookings need a start and end time; completed bookings also need a final amount in NPR.
- Admin edits are recorded in `booking_events`. Admin accounts lock for 15 minutes after five failed login attempts.

## Configure the business details

- Edit `frontend/src/siteConfig.js` to add the public phone, WhatsApp number, email, addresses, opening hours, map embed URL, and social links. Empty values are hidden in the site UI.
- Edit `frontend/src/locales/en.json` and `frontend/src/locales/ne.json` to update public UI copy.
- Change service names, descriptions, active state, order, or starting prices in the database. Change active service areas in the `municipalities` table. New deploys do not reset data already in the database.
- The initial service and municipality values are seeded in migrations `002_seed_services.sql` and `003_municipalities.sql`.

## Production and Docker

The Dockerfile installs frontend dependencies, runs `npm run build`, installs `backend/requirements.txt`, and copies the built frontend into the Flask image. Configure these server environment variables in your deployment platform:

- `DATABASE_URL`
- `SECRET_KEY`
- `FRONTEND_ORIGINS` with the deployed site's full origin, including `https://`
- `SESSION_COOKIE_SECURE=1` for HTTPS
- `TURNSTILE_SECRET_KEY`
- Optional Telegram credentials

Set the public Turnstile key as a Docker build argument, since it is required while Vite builds:

```sh
docker build \
  --build-arg VITE_TURNSTILE_SITE_KEY=your_public_site_key \
  -t cleaning-service .
```

The container serves the site and API on the same origin and listens on `${PORT:-10000}`. With same-origin hosting, leave `VITE_API_BASE_URL` empty. Apply database migrations before or during deployment by running `python migrate.py` from the backend directory with the production environment configured. Create the first admin with `python create_admin.py`; `backend/prod_setup.py` is also available as an interactive helper that validates a production database URL, applies migrations, and creates an admin without replacing the saved development URL.

For a real launch, replace both Turnstile test keys with keys from the same Cloudflare widget. Keep backend secrets only in the deployment environment, and use HTTPS so the admin session cookie can be marked secure.

## Useful frontend commands

Run these from `frontend/`:

```sh
npm run dev       # Vite development server
npm run build     # Production bundle in frontend/dist
npm run preview   # Serve the built bundle locally
npm run lint      # Oxlint
```

