# Codex Response - 2026-05-20

## Architect
Add the backend API contract without forcing the static frontend to depend on it. The server should own validation and JWT auth; the React admin page should detect API availability and keep local fallback.

## Critic
Do not call this production-complete until a real `DATABASE_URL`/PostgreSQL equivalent is configured and the admin credentials are tested outside the sandbox. A local fallback is useful, but it is not a substitute for persistence.

## Engineer
Implement `adminAuth` and `adminAds` helpers, wire Express routes in `server/index.js`, add `admin_ads` table/indexes, adapt `src/services/ads.js`, and update `AdminAds.jsx` to support API login plus local fallback.

## Product Manager
The admin screen should make the current mode visible. Users need to know whether changes are stored in PostgreSQL through JWT API or only localStorage.
