# NivoraWatt

NivoraWatt is a facility energy monitoring app. It charts building-level electricity consumption, flags rooms using more energy than expected outside scheduled hours, and estimates potential monthly savings in AED. It ships with simulated campus telemetry and accepts incremental meter readings through the API.

## What you can do

| Page | What it shows |
| --- | --- |
| Energy Dashboard `/` | Campus and building consumption, the week's highest consumer, 24-hour usage, building alerts, and a 24-hour forecast for the campus or a selected building. |
| Waste Finder `/waste` | A filterable room table, waste hours, estimated monthly savings, and room-specific recommendations for flagged rooms. |
| Buildings `/buildings` | Per-building usage, status, and hourly and daily limits. |
| Facilities `/manage/buildings`, `/manage/rooms`, `/manage/schedules` | Browse facility records and a weekly room schedule. Admins can add, edit, and delete buildings, rooms, and schedule blocks. |
| Settings `/settings` | Check the API, data source, latest meter reading, and ingest status. Admins can save or reset the shared tariff, alert threshold multiplier, and auto-refresh interval. Signed-in users can change their own password. |

Visitors can browse the workspace and generate recommendations without an account. To edit facility records or shared settings, select **Admin** in the sidebar and enter the configured admin access code. The legacy browser path `/login` redirects to the dashboard. API clients have a separate username/password endpoint.

Waste detection compares each room's hourly kWh against its baseline and weekly schedule. By default, at least two unscheduled hours above 1.5 times the room baseline in the latest 24-hour reading window flag a room. The savings estimate scales excess usage to a 30-day month and applies the configured tariff, initially AED 0.38/kWh. The dashboard compares the latest hour and latest 24-hour total with building limits. The forecast averages available readings from the same hour on previous days, using a seven-day lookback by default. These calculations use the latest available reading as their reference time.

Recommendations work locally with built-in rules. When configured, the Anthropic Messages API receives room facts and rewrites the recommendation text. The rules still supply the action, priority, and savings figures. Provider errors, timeouts, and invalid output fall back to rule-based text.

## Quick start

Use Node.js 18.17 or newer and npm, as specified by the repository manifests. MongoDB is optional for local use. Run these commands from the repository root.

```sh
npm run setup
npm run dev:json
```

Open **http://localhost:5173**. The Express API runs on **http://localhost:5000/api**, and Vite proxies browser requests to it.

`npm run setup` installs the root, backend, and frontend dependencies, creates any missing `.env` files from the tracked examples, and regenerates the tracked demo JSON. A newly created `backend/.env` gets random ingestion and JWT secrets. Existing environment files are left as they are. To use the lockfiles and keep the bundled fixtures as checked out, run `npm ci`, `npm --prefix backend ci`, `npm --prefix frontend ci`, and `node scripts/setup-env.js` in place of `npm run setup`.

`npm run dev:json` forces `DATA_SOURCE=json` and runs Vite with a plain Node backend. Restart the command after backend code or configuration changes. For backend auto-reload with nodemon, put `DATA_SOURCE=json` in `backend/.env` and run `npm run dev`.

### Enable admin access

1. Run `npm run hash-password` in an interactive terminal. Enter the desired access code twice. Use at least 12 characters and at most 72 UTF-8 bytes.
2. Set `ADMIN_USERNAME` to your chosen username and `ADMIN_PASSWORD_HASH` to the generated bcrypt hash in `backend/.env`. Put single quotes around the hash in that file and keep the password itself out of it.
3. Check that `JWT_SECRET` is set to at least 32 random characters and differs from the example placeholder. If needed, generate a value with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
4. Restart the API and enter the original password in the sidebar's **Admin** prompt. The username is used by API clients that sign in through `POST /api/auth/login`.

An optional API viewer account uses `VIEWER_USERNAME` and `VIEWER_PASSWORD_HASH`. Generate a separate hash and choose a username distinct from the admin's. Browser sessions use a bearer JWT stored in tab session storage. The default expiry is two hours.

Admins can rotate their password in **Settings → Change password**. A successful change makes the new password the admin access code, returns a replacement session, and invalidates other sessions for that account. Password overrides are stored in MongoDB or in `backend/src/data/runtime-overrides.json.credentials` in explicit JSON mode. That file survives the facility-data reset. For recovery, generate a new configured hash and rotate `JWT_SECRET` before restarting. Rotating the JWT secret invalidates all current sessions.

## Data sources

| Configuration | Behavior |
| --- | --- |
| `DATA_SOURCE=json` | Uses local JSON data. Facility edits, settings, and meter readings are held in memory and saved to the ignored `backend/src/data/runtime-overrides.json`. Password overrides use the credential file described above. |
| `DATA_SOURCE=mongo` with a reachable, populated database | Reads and writes use MongoDB, including settings and password overrides. |
| `DATA_SOURCE=mongo` with MongoDB unavailable or empty at startup | Public reads use JSON fallback data. Sign-in, session verification, and writes that require MongoDB return HTTP 503. Once MongoDB is reachable and populated, restart the API so it can open the MongoDB repository. An already-open repository can resume use after a connection recovers. |

The bundled generator creates five buildings, 20 rooms, 129 weekly schedule blocks, and 14 days of hourly readings by default. On startup, the JSON repository regenerates missing or more-than-two-hours-old demo telemetry in memory unless a saved facility-data snapshot exists. Facility record edits and meter ingestion save a full snapshot, which is then loaded on subsequent starts. Saving shared settings alone can persist just those settings while the demo telemetry remains eligible for regeneration. To discard saved JSON facility data and shared settings, stop the API, run `npm run data:reset`, and start it again.

### Use MongoDB

Run a local MongoDB instance or use a hosted MongoDB instance such as Atlas. Set `DATA_SOURCE=mongo` and `MONGO_URI` in `backend/.env`. To populate a database with the demo fixtures, run `npm --prefix backend run seed` before starting the API. This command skips insertion if the database already contains buildings. Seeding refreshes the tracked fixtures first if they are missing or stale.

**Destructive demo reseed.** The root command `npm run seed` invokes the backend's reset variant. It clears the buildings, rooms, schedules, and energy-readings collections in the configured database before importing simulated data. The settings and credentials collections are retained.

## Environment variables

Use [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example) as templates. Local public browsing in explicit JSON mode requires neither a database nor account credentials. For `NODE_ENV=production`, startup requires a valid admin username, bcrypt hash, JWT secret, and explicit `CORS_ORIGIN` other than `*`. If viewer credentials are configured, both must be valid.

### Backend

| Variable | Code default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Use `production` for production startup checks. The test command sets `test`. |
| `PORT` | `5000` | Express listen port. |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed browser origin or comma-separated origins. Set the exact frontend origin on a split deployment, without an API path. |
| `LOG_LEVEL` | `info` (`silent` in tests) | Logger level. Supports `debug`, `info`, `warn`, `error`, and `silent`. |
| `DATA_SOURCE` | `mongo` | Set `json` for local persistence without MongoDB. |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/campuswatt` | MongoDB connection string. The default database name is `campuswatt`. |
| `MONGO_TIMEOUT_MS` | `3000` | MongoDB server-selection timeout in milliseconds. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | Unset | Admin sign-in configuration. The example contains placeholders. |
| `VIEWER_USERNAME`, `VIEWER_PASSWORD_HASH` | Unset | Optional read-only API account. |
| `JWT_SECRET` | Unset | JWT signing secret of at least 32 characters. Setup fills it when creating a new backend environment file. |
| `JWT_EXPIRES_IN` | `2h` | Session lifetime, for example `30m` or `8h`. |
| `INGEST_API_KEY` | Unset | Shared key for meter ingestion. Setup fills it for a new backend environment file. Replace the example value if you copied the example by hand. |
| `LLM_API_KEY` | Unset | Optional Anthropic API key for rewriting recommendations. |
| `LLM_MODEL` | `claude-haiku-5-5` | Model identifier sent to Anthropic. Set a model available to your account when enabling the provider. |
| `LLM_TIMEOUT_MS` | `5000` | Timeout for the optional recommendation provider. |
| `TARIFF_AED_PER_KWH` | `0.38` | Default tariff assumption in AED/kWh. Saved facility settings can override it. |
| `HIGH_USAGE_MULTIPLIER` | `1.5` | Room-level waste threshold relative to baseline use. |
| `WASTE_WINDOW_HOURS`, `MIN_WASTE_HOURS` | `24`, `2` | Lookback window and minimum waste hours needed to flag a room. |
| `FORECAST_LOOKBACK_DAYS` | `7` | Same-hour lookback for the 24-hour forecast. |
| `ALERT_WARNING_RATIO`, `DAILY_LOAD_FACTOR` | `0.9`, `0.7` | Warning starts above this share of the limit. Daily limit is the hourly limit times 24 times the load factor. Usage above 100% is critical. The shared settings multiplier scales both limits. |
| `CAMPUS_UTC_OFFSET_HOURS` | `4` | Fixed backend UTC offset for campus calculations. The frontend displays UAE time. |

### Frontend

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Browser API base URL, embedded at build time. Keep it relative for a same-origin build. For split hosting, use the API's full HTTPS URL including `/api`. |
| `VITE_PROXY_TARGET` | `http://localhost:5000` | Backend origin to which Vite proxies `/api` in development and preview. Change it if you change the API port. |

Put secrets on the backend. Vite variables are public.

## Build, run, and test

| Root command | What it does |
| --- | --- |
| `npm run setup` | Install dependencies, create missing environment files, and regenerate the demo fixtures. |
| `npm run dev` | Start the nodemon API and the Vite frontend with the configured data source. |
| `npm run dev:json` | Start the API in explicit JSON mode and run Vite. |
| `npm run build` | Build the frontend into `frontend/dist/`. |
| `npm start` | Start Express. If `frontend/dist/` exists, Express also serves the client and supports browser deep links. |
| `npm run demo` | Build the frontend and start Express on one port, default `5000`. Use `VITE_API_URL=/api` for the build. The backend uses its configured data source. |
| `npm run generate` | Regenerate the tracked demo files in `backend/src/data/` through the current hour. To set the history length, use `npm --prefix backend run generate -- --days 21`. |
| `npm run seed` | Clear and reseed the four MongoDB data collections. See [Use MongoDB](#use-mongodb) for the non-reset command. |
| `npm run data:reset` | Clear the saved JSON runtime snapshot. Restart the API to reload generated data. |
| `npm run hash-password` | Prompt for a password and print its bcrypt hash. |
| `npm test` | Run the backend Jest suite in band. |

To preview the built frontend separately, start the API, then run `npm --prefix frontend run preview` and open **http://localhost:4173**. For split hosting, the repository includes [`render.yaml`](render.yaml) for the API and [`frontend/vercel.json`](frontend/vercel.json) for client route rewrites. See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the Render, Vercel, and Atlas deployment walkthrough.

The backend has 195 tests across 10 Jest suites. Unit tests cover waste, savings, alerts, forecast, recommendations, and schedule rules. Supertest exercises the Express API using JSON-backed fixtures, including authorization, password changes, facility CRUD, shared settings, ingestion, and empty datasets. Live MongoDB and Anthropic services are outside the test suite. The frontend has a Vite build command and no automated test script.

## API reference

The Express API is mounted at `/api`. JSON responses use `{ success, data, error, meta }`. The metadata includes `dataSource` and `generatedAt`. Errors include a code and message and may include validation details.

| Method and path | Access | What it does |
| --- | --- | --- |
| `GET /api/health` | Public | API status and version, active data source, latest reading, configured recommendation provider, and whether ingestion is enabled. |
| `GET /api/dashboard/summary` | Public | KPIs, hourly series, building summaries, alerts, and weekly ranking. Optional query parameters `tariff` and `thresholdMultiplier` override shared settings for the request. |
| `GET /api/dashboard/forecast` | Public | Recent history and a 24-hour forecast. Optional `buildingId` accepts a building ID or code. Omit it or pass `all` for campus data. |
| `GET /api/dashboard/alerts` | Public | Active alerts and building statuses. Optional query parameter `thresholdMultiplier`. |
| `GET /api/waste` | Public | Room waste analysis and potential savings. Optional query parameter `tariff`. |
| `POST /api/recommendations` | Public | Generate recommendations for flagged rooms. Body accepts `roomIds` (1–100 IDs) and an optional numeric `tariff`. Results indicate `ai` or `rule-based` and list skipped rooms. |
| `GET /api/buildings`, `GET /api/buildings/:id` | Public | List or retrieve buildings with room counts. |
| `POST /api/buildings`, `PUT /api/buildings/:id`, `DELETE /api/buildings/:id` | Admin | Create or update with `code`, `name`, `floors`, and `thresholdKwhPerHour`. Deleting a building with rooms requires `?cascade=true` and removes its rooms, schedules, and readings. |
| `GET /api/rooms`, `GET /api/rooms/:id` | Public | List or retrieve rooms. The list accepts `buildingId`. |
| `POST /api/rooms`, `PUT /api/rooms/:id`, `DELETE /api/rooms/:id` | Admin | Create or update with `code`, `name`, `buildingId`, `floor`, `type`, `areaM2`, and `baselineKw`. Room types are `lecture_hall`, `lab`, `office`, `library`, and `server_room`. Deleting a room removes its schedules and readings. |
| `GET /api/schedules` | Public | List weekly blocks, optionally filtered by `roomId` and `buildingId`. |
| `POST /api/schedules`, `PUT /api/schedules/:id`, `DELETE /api/schedules/:id` | Admin | Manage weekly blocks. A body includes `roomId`, `dayOfWeek` (Sunday is 0), `startHour`, `endHour`, and `courseName`. Overlaps in the same room return HTTP 409. |
| `GET /api/settings` | Public | Shared settings and defaults. |
| `PUT /api/settings`, `DELETE /api/settings` | Admin | Save or reset `tariff`, `thresholdMultiplier`, and `refreshSeconds` (30, 45, or 60 seconds). |
| `GET /api/energy/building/:id` | Public | Building time series. Optional `from`, `to`, and `granularity` (`hour` or `day`). The maximum date range is 92 days. |
| `POST /api/energy/ingest` | Meter key | Store incremental meter readings. See [Meter ingestion](#meter-ingestion). |
| `POST /api/auth/admin` | Access code | Exchange `{ "accessCode": "..." }` for an admin session. |
| `POST /api/auth/login` | Account credentials | Exchange `{ "username": "...", "password": "..." }` for an admin or configured viewer session. |
| `GET /api/auth/me` | Bearer token | Validate the session and return its role. |
| `PUT /api/auth/password` | Bearer token | Change the signed-in account's password. Send `{ "currentPassword": "...", "newPassword": "..." }` to get a replacement session. |

Session responses return `token`, `role`, and `expiresIn` in seconds inside `data`. Send the JWT as `Authorization: Bearer <token>` for protected account or admin routes. Admin access, username/password login, and password-change attempts reaching the limiter share a five-failed-attempt limit per IP per 15 minutes.

### Meter ingestion

Set `INGEST_API_KEY` in the backend and send it in the `x-api-key` header. Use a room ID from `GET /api/rooms`. The example uses a room in the bundled dataset.

```http
POST /api/energy/ingest
Content-Type: application/json
x-api-key: <INGEST_API_KEY>

{"roomId":"room-eng-101","kwh":0.85}
```

Send the incremental kWh measured since the last report. The API adds the value to the room's hourly bucket, so sending the same reading twice adds it twice. You can send one reading or an array of up to 1,000 readings within the API's 200 KB JSON body limit. An omitted `timestamp` defaults to receipt time. An explicit timestamp can be an ISO 8601 value. Unknown rooms and timestamps more than five minutes in the future return HTTP 422. Invalid inputs such as negative kWh return HTTP 400. Successful ingestion returns HTTP 201. The ingest route allows up to 120 requests per minute per IP, subject to the overall API limit.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The frontend cannot reach the API | Open `http://localhost:5000/api/health` and check that the Vite proxy target matches the backend port. For split hosting, check the built `VITE_API_URL` and the API's `CORS_ORIGIN`. |
| The UI reports an offline dataset | This is expected in explicit JSON mode. If you configured MongoDB, check the connection and whether the database contains buildings, then restart the API. |
| Admin access reports that sign-in is unavailable | Check the API log for missing or placeholder admin credentials. If you configured MongoDB, the credential store must be available even while the UI can display JSON data. |
| Ingestion is disabled | Set a real `INGEST_API_KEY` and restart the API. The health endpoint reports ingestion as enabled whenever the configured key is nonempty, including if the example value is still set. |

## Tech stack and layout

| Path | Role |
| --- | --- |
| [`package.json`](package.json), [`scripts/setup-env.js`](scripts/setup-env.js) | Root npm commands and environment setup. Root, backend, and frontend each have a manifest and lockfile. |
| [`frontend/src/`](frontend/src/) | React 18, React Router 6, Vite 5, Tailwind CSS 3, Recharts, Axios, and Lucide. `main.jsx` initializes the client and `App.jsx` defines browser routes. |
| [`backend/server.js`](backend/server.js), [`backend/src/app.js`](backend/src/app.js) | Node.js ESM and Express 4. The entry point checks config and initializes storage. The app wires middleware, the API, and the built frontend. |
| [`backend/src/`](backend/src/) | Routes, controllers, Zod validators, analytics services, JWT and bcrypt authentication, Mongoose models, and MongoDB and JSON repositories. |
| [`backend/src/data/`](backend/src/data/), [`backend/scripts/`](backend/scripts/) | Simulated campus fixtures, generator, seed and reset scripts, and password hashing. |
| [`backend/tests/`](backend/tests/) | Jest and Supertest suites. |
| [`docs/screenshots/`](docs/screenshots/) | Repository screenshots of the dashboard, waste finder, recommendations, and buildings. |
