# CREVORA

CREVORA is a React website served by Express. PostgreSQL stores contact enquiries and CMS content. TanStack Router handles page routes, and Vite builds the client and server-rendered pages.

## Requirements

- Node.js 22.12 or newer
- PostgreSQL with a database and user that can create tables and indexes

## Run on a VPS

1. Copy `.env.example` to `.env` or set the same variables in your process manager. Configure `DATABASE_URL`, `CMS_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD`, and a long random `SESSION_SECRET`. Keep these values private. Optionally set `ADMIN_PATH` to a unique path such as `/lumberjack`.
2. Install dependencies and build the production app:

   ```sh
   npm ci
   npm run build
   ```

3. Apply the schema to the production database explicitly:

   ```sh
   NODE_ENV=production DB_PUSH_TARGET=production DB_PUSH_CONFIRM_PRODUCTION=YES npm run db:push
   ```

   This schema push creates missing CMS tables and adds missing columns. It does not drop tables or content. Back up the database before applying schema changes.

4. Start the app with the same environment and database:

   ```sh
   NODE_ENV=production PORT=5000 npm run start
   ```

   Put the app behind your HTTPS reverse proxy. The admin session cookie is secure in production and requires HTTPS in the browser. `/api/health` checks database connectivity.

`npm ci` uses the checked-in `package-lock.json`; do not delete `package.json` because it defines the app's dependencies and run scripts. The package is named `crevora`. Use Node.js 22.12 or newer on the VPS to match the app's toolchain and dependency requirements.

## Admin login

Use the email and initial password in `CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD`. After the first successful login, the password is stored as a salted scrypt hash in PostgreSQL and can be changed from the dashboard. Older deployments may still use `ADMIN_EMAIL` and `ADMIN_PASSWORD` for initial bootstrap; the `CMS_ADMIN_*` settings take priority if both sets are present. The dashboard path defaults to `/lumberjack`; set `ADMIN_PATH` to change it. `/admin`, `/login`, and `/sign-in` return 404.

- A “not configured” response means one or more admin settings or `SESSION_SECRET` are missing from the running service.
- An “incorrect” response means the submitted credentials do not match the current database password (or, before the first login, the effective bootstrap settings). Verify the process manager's environment, not just the shell's `.env`.
- If the `SESSION_SECRET` changes, sign in again so the browser receives a new session.
- For emergency password reset, run `npx tsx scripts/reset-admin-password.ts` interactively. The script never accepts a password argument and prompts for hidden input. Password changes and emergency resets invalidate all active sessions.

## Development on Replit or locally

Install dependencies with `npm ci` and provide `DATABASE_URL`, `CMS_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD`, and `SESSION_SECRET`. The schema consumed by `npm run db:push` is [server/schema.sql](./server/schema.sql). For a development database, explicitly select the development target. In PowerShell:

```powershell
$env:NODE_ENV = "development"
$env:DB_PUSH_TARGET = "development"
npm run db:push
npm run dev
```

For bash/zsh, use `NODE_ENV=development DB_PUSH_TARGET=development npm run db:push`.
The push script requires a target and refuses ambiguous production pushes. Never
use a production `DATABASE_URL` with the development target.

The development server listens on port 5000. The Replit workflow uses its managed development database and applies only the development schema.

## Build and validation

```sh
npm run build
npm test
npm run lint
```

 Contact enquiries submitted through the website appear in the admin inbox. The contact form saves an enquiry only after the visitor agrees to the privacy notice. The database schema is documented in `server/schema.sql`.

The admin media library accepts JPG, PNG, GIF, WebP, AVIF, MP4, and WebM files up to 100 MB. Uploads are stored in `public/uploads/` and served from `/uploads/`; back up this directory with the database when moving or restoring the site. The directory is intentionally excluded from Git.
