# Codex Response - 2026-05-22 Vercel Blank Page

Hardcoding `base: '/gov-jobs-aggregator/'` is correct for GitHub Pages but wrong for Vercel root deploys. Vercel will request assets from `/gov-jobs-aggregator/...`, which can make the app look blank.

Plan: change `vite.config.js` to use `process.env.VITE_BASE_URL || '/'`, add `vercel.json`, keep README PostgreSQL blockers unchanged, and run build/lint where available.
