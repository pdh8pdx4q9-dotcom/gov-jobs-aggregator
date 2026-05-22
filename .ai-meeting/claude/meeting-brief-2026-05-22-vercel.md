# Meeting Brief - 2026-05-22 Vercel Blank Page

Human note in README says the Vercel app opens to a white page.

Architect: the likely cause is a deployment base mismatch; GitHub Pages needs `/gov-jobs-aggregator/`, while Vercel root needs `/`.
Critic: do not change app behavior or backend scope while debugging a static hosting issue.
Engineer: make the Vite base environment-driven and add a Vercel SPA rewrite.
Product Manager: public Vercel access is a release blocker because the app appears broken even though GitHub Pages works.
