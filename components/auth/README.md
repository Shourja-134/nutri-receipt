# Authentication Entry Gate

`AuthPanel` is rendered by `app/page.tsx` when no valid authenticated session cookie is present. It provides sign-in, account creation, and password-recovery views styled in the dark glassmorphic studio palette.

## Current behavior

- **Sign in** (`POST /api/auth/login`) and **Create account** (`POST /api/auth/signup`) validate inputs client- and server-side, verify `scrypt` password hashes against Neon Serverless Postgres (`users` via `@neondatabase/serverless`), create a row in `auth_sessions`, and set an HMAC-signed HTTP-only `nutri_session` cookie.
- **Account privacy on failed sign-in**: Both unregistered emails and wrong passwords return the same `401` `"Invalid email or password."` response; `AuthPanel` offers a **Create account** recovery action that switches to signup and preserves the entered email.
- **Session check** (`GET /api/auth/session`) runs on initial load in `app/page.tsx` so protected shopping state only opens when the server verifies the session cookie.
- **Sign out** (`POST /api/auth/logout`) deletes the server session record and clears the HTTP-only cookie.
- **Password recovery** (`POST /api/auth/forgot-password`) returns an account-neutral confirmation without confirming whether an email exists. Email delivery is not wired yet.
- Protected `/api/*` routes enforce `requireAuth()` on the server and return `401` if unauthenticated.
