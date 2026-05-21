# Architect Final Decision - 2026-05-20

## Decision
Build a focused backend persistence/JWT slice for admin ads while preserving local fallback for the current static frontend workflow.

## Do Now
- Add JWT signing/verification middleware using `JWT_SECRET`.
- Add `/api/admin/login` with environment-based admin credentials.
- Add protected `/api/admin/ads` CRUD/toggle routes.
- Add PostgreSQL `admin_ads` schema.
- Update the admin ads UI and service to use API mode when logged in and localStorage otherwise.
- Add targeted tests and README notes.

## Defer
- Live PostgreSQL migration/audit.
- Real production admin credential setup.
- Public ad rendering and tracking from the new `admin_ads` table.
- Dynamic sitemap/detail route export.

## Reason
This advances the README's next backend phase without breaking the already deployed static app or pretending that sandbox-only checks prove live database readiness.
