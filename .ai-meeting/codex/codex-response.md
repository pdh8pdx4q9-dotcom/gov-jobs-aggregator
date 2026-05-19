# Codex Response - 2026-05-20

## Technical Challenge
- I do not recommend attempting a full PostgreSQL-backed admin release in this run because the environment cannot verify DB connectivity.
- I do recommend implementing a durable frontend/admin foundation with typed mock data, local mutation flows, and route wiring, then documenting the backend persistence as the next phase.

## Proposed Scope
- Add SEO metadata generation for home/detail/source/admin routes and static robots/sitemap files for GitHub Pages.
- Add admin ads management UI with create/edit/delete/toggle flows against a service boundary.
- Add tests for SEO metadata and admin ads interactions.
- Update README truthfully: foundation ready, backend persistence still next.

## Deferred
- JWT admin auth.
- PostgreSQL ads table migrations and write endpoints.
- Production click/impression analytics persistence.
