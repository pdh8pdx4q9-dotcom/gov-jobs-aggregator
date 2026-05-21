# Meeting Brief - 2026-05-20

## Project
`gov-jobs-aggregator`

## Context
- Existing README marked SEO/admin ads foundation complete.
- Next actionable README item: connect backend persistence/JWT for admin ads management.
- Apple Notes content could not be read from this sandbox, so existing README work remains the source of truth.

## Must Have
- PostgreSQL-ready `admin_ads` schema.
- JWT-protected admin login and ads CRUD API.
- Frontend admin ads screen remains usable without a backend through localStorage fallback.
- Tests and README update.

## Risk / Challenge
- Live PostgreSQL verification and real credential setup cannot run in this sandbox.
- The existing GitHub Pages deployment still needs fallback behavior because it may not have an API server.
