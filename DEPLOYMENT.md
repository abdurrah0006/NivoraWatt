# NivoraWatt production deployment

This repository is configured for:

- **MongoDB Atlas**: persistent MongoDB database
- **Render**: Express API (`backend/`)
- **Vercel**: React/Vite client (`frontend/`)

Deploy in this order: Atlas, seed data, GitHub, Render, then Vercel.

## 1. Create an Atlas database

1. Create an Atlas organization/project and a free M0 deployment.
2. In **Database Access**, create a database user with the `readWrite` role. Use a strong password.
3. In **Network Access**, add `0.0.0.0/0` for this deployment. This permits Render to reach Atlas; restrict it later if you move to Render static outbound IPs.
4. Select **Connect > Drivers > Node.js** and copy the SRV connection string. Replace `<password>` with the URL-encoded database-user password and set the database name to `campuswatt`.

Example only (do not commit it):

```text
mongodb+srv://<user>:<url-encoded-password>@<cluster-host>/campuswatt?retryWrites=true&w=majority
```

## 2. Seed Atlas before hosting the API

From the project root, create a local backend environment file and add the Atlas URI:

```powershell
Copy-Item backend/.env.example backend/.env
```

Set `MONGO_URI` in `backend/.env` to the Atlas connection string, then run:

```powershell
npm --prefix backend ci
npm --prefix backend run seed:reset
```

This project intentionally falls back to its bundled JSON data when MongoDB is empty or unavailable. Seeding before the first Render deploy ensures all edits from the live app save to Atlas immediately.

## 3. Publish to GitHub

Create an empty GitHub repository, then run these commands from the project root. Replace the placeholder with your repository URL.

```powershell
git init
git add .
git commit -m "Prepare NivoraWatt for deployment"
git branch -M main
git remote add origin https://github.com/<your-account>/<your-repository>.git
git push -u origin main
```

Never commit `backend/.env`, an Atlas URI, passwords, or API keys. `.gitignore` already excludes environment files.

## 4. Deploy the API on Render

1. In Render, choose **New > Blueprint** and connect the GitHub repository.
2. Render detects `render.yaml`. Keep the service name or choose a unique one.
3. When Render requests secret values, enter:
   - `MONGO_URI`: the exact Atlas URI used for seeding.
   - `CORS_ORIGIN`: temporarily use `https://placeholder.invalid`.
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH`: see [section 7](#7-admin-login-environment-variables). Render generates `JWT_SECRET` for you.
4. Create the Blueprint and wait for the deploy to finish.
5. Open `https://<your-render-service>.onrender.com/api/health`. It should return JSON whose `dataSource` is `mongo`.

Do not add `PORT`: Render supplies it automatically.

## 5. Deploy the frontend on Vercel

1. In Vercel, choose **Add New > Project** and import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Keep the detected Vite build settings (`npm run build`, output `dist`).
4. Add this production environment variable and deploy:

```text
VITE_API_URL=https://<your-render-service>.onrender.com/api
```

5. Copy the resulting production URL, for example `https://your-app.vercel.app`.

## 6. Lock the API to Vercel and redeploy

In Render, open the API service's environment settings and change `CORS_ORIGIN` to the exact Vercel production URL, with no trailing slash:

```text
https://your-app.vercel.app
```

Save and redeploy the API. If you use Vercel preview deployments, either add their precise origins as a comma-separated list or use a separate preview API.

## 7. Admin login: environment variables

### Backend host (Render service → Environment)

| Variable | Example (placeholders only) | Notes |
|---|---|---|
| `NODE_ENV` | `production` | Already in `render.yaml` |
| `CORS_ORIGIN` | `https://your-app.vercel.app` | Exact Vercel production URL. `https://`, no trailing slash, no path. Several: comma-separated |
| `ADMIN_USERNAME` | `NivoraWatt.manager` | Account name for clients that use `/api/auth/login` |
| `ADMIN_PASSWORD_HASH` | `$2a$12$<53 more characters>` | Hash the admin access code with `npm run hash-password`. Paste **without** quotes in Render |
| VIEWER_USERNAME | [INSERT VIEWER USERNAME] | Optional account name for API clients using `/api/auth/login` |
| VIEWER_PASSWORD_HASH | [INSERT VIEWER PASSWORD] | Optional bcrypt hash for the API viewer account |
| `JWT_SECRET` | `<96 hex characters>` | `render.yaml` generates one. Or create your own (below) |
| `JWT_EXPIRES_IN` | `2h` | Optional |
| `MONGO_URI`, `INGEST_API_KEY`, … | unchanged | Keep your current values |

The API **refuses to start** in production if `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` or `JWT_SECRET` is missing, if `JWT_SECRET` is shorter than 32 characters, or if `CORS_ORIGIN` is `*` or empty. Render's deploy log lists each problem.

### Frontend host (Vercel → Project → Settings → Environment Variables)

| Variable | Example | Notes |
|---|---|---|
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` | Must be `https://`. Built into the JavaScript, so never put secrets in `VITE_` variables |

No admin values ever go to Vercel.

### Create the secrets (on your own computer)

```bash
cd backend
npm install
npm run hash-password        # type the password twice (hidden); copy the printed hash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # a JWT_SECRET
```

Nothing is written to disk. Paste the values straight into Render. Do not save them in a file in the repository.

### HTTPS and CORS

- Render (`*.onrender.com`) and Vercel (`*.vercel.app`) serve **HTTPS only**, so the password and token are encrypted in transit. Always use the `https://` URLs.
- `CORS_ORIGIN` must match the browser's origin exactly: `https://your-app.vercel.app`, not `https://your-app.vercel.app/` and not `…/api`. Vercel preview URLs are blocked unless you add them to the list.

### Go-live order

1. **Set the env vars on Render** (`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, check `CORS_ORIGIN`). If you use the Blueprint, sync it so the new keys appear.
2. **Push the code and redeploy the backend.** Wait until `GET https://<render>/api/health` returns 200.
3. **Redeploy the frontend** on Vercel (a push to `main` does this).
4. **Test admin access.** Open the Vercel URL, select **Admin** in the sidebar and enter the access code. Add and delete a test building, then select **Logout**.
5. **Test public viewing.** Open the Vercel URL in a private window. Verify that Manage shows view-only access and Settings displays the current values.
6. **Test API permissions.** Confirm an anonymous facility read returns 200, an anonymous write returns 401, and a write with a viewer token returns 403.

### Rotation

- To change the admin password, sign in and use **Settings → Change password**. The new password becomes the admin access code and is saved in MongoDB. Sign-in and password changes require the configured credential store to be online.
- To recover a forgotten admin password, generate a new hash with `npm run hash-password`. Set `ADMIN_PASSWORD_HASH` and a new `JWT_SECRET` on Render, then redeploy.
- **Log out everyone now:** replace `JWT_SECRET` on Render and redeploy. All existing tokens stop working immediately.

## Verification checklist

1. `GET /api/health` reports `dataSource: "mongo"`.
2. Open the Vercel URL and confirm the dashboard loads.
3. Log in as admin, create a harmless test building, refresh the page, and confirm it persists.
4. Confirm the browser network requests go to the Render `/api` URL and have no CORS errors.
5. Log out and confirm the Manage pages show *View only* and `POST /api/buildings` without a token returns 401.
6. Confirm no response in the browser's Network tab contains the password or the `$2a$` hash.

## Updating the site

Push to `main`. Render automatically redeploys the API and Vercel automatically redeploys the frontend. When changing `VITE_API_URL`, redeploy Vercel because Vite embeds it at build time.
