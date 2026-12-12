# Authentication Entry Gate

`AuthPanel` is rendered by `app/page.tsx` when no valid authenticated session cookie is present. It provides sign-in, account creation, and password-recovery views styled in the dark-studio palette.

## Current behavior

- **Sign in** (`POST /api/auth/login`) and **Create account** (`POST /api/auth/signup`) validate inputs client- and server-side, verify credentials against SQLite (`users` via `node:sqlite`), create a row in `auth_sessions`, and set an HMAC-signed HTTP-only `nutri_session` cookie.
- **Session check** (`GET /api/auth/session`) runs on initial load in `app/page.tsx` so protected shopping state only opens when the server verifies the session cookie.
- **Sign out** (`POST /api/auth/logout`) deletes the server session record and clears the HTTP-only cookie.
- **Password recovery** (`POST /api/auth/forgot-password`) returns an account-neutral confirmation without confirming whether an email exists. Email delivery is not wired yet.
- Google and GitHub sign-in buttons remain omitted until OAuth provider integrations are configured.
- Protected `/api/*` routes enforce `requireAuth()` on the server and return `401` if unauthenticated.
