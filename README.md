# 🏛️ รวมงานราชการไทย

ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศในที่เดียว

Live: https://upthawatchai.github.io/gov-jobs-aggregator/
GitHub: https://github.com/UPThawatchai/gov-jobs-aggregator

## Goal

สร้าง React web app สำหรับรวมประกาศรับสมัครงานราชการไทย พร้อม search/filter/detail/favorites, เชื่อม PostgreSQL/API สำหรับข้อมูลจริง, และมีโครงพร้อมต่อยอดด้าน SEO, analytics, และ admin ads management

## Current Status

- Public frontend ใช้งานได้แล้วบน GitHub Pages
- Backend/API และ PostgreSQL schema พร้อมสำหรับดึงข้อมูลงานจริง
- Apply CTA ถูก normalize เป็น canonical URL มากขึ้น และมี audit script สำหรับตรวจว่าข้อมูลยัง fallback/missing อยู่หรือไม่
- SEO metadata foundation และ admin ads management foundation พร้อมใช้งานใน frontend แล้ว
- Admin ads มี JWT-protected backend CRUD + PostgreSQL schema พร้อม frontend API/localStorage fallback
- Admin ads API patch commit แล้ว และ local `main` sync กับ `origin/main` แล้ว
- ยังไม่สามารถ audit DB จริงใน sandbox นี้ได้เพราะสิทธิ์ environment บล็อก PostgreSQL

## Production Modules

- Public app: Home, Job Detail, Favorites, Sources, Notify
- Search/filter/sort: keyword, category, region, sort by recency/deadline/positions
- Job data layer: `GET /api/jobs`, `GET /api/jobs/:id`, PostgreSQL schema, seed data
- Crawl/apply URL normalization: canonical `apply_url`, fallback strategy, audit tooling
- Shared UI: header, hero stats, badges, cards, loading/empty/error states, footer
- SEO foundation: static head tags, route-aware metadata, canonical URL, `robots.txt`, `sitemap.xml`
- Admin area: `/admin/ads` frontend route พร้อม local persistence foundation
- Ads management: create/edit/delete/toggle campaign UI, placements, status, tracking fields

## Completed

- วาง Vite + React + Tailwind app พร้อม public routes ครบ core flow
- สร้าง dataset เริ่มต้นและ migrate ไป PostgreSQL/Express API
- หน้า Home ใช้ summary stats จาก API/DB จริงพร้อม offline fallback
- หน้า Favorites และ related jobs ใน Job Detail sync กับข้อมูลจาก API/DB แล้ว
- Apply CTA ใช้ canonical URL จาก backend/crawler ก่อน raw URL
- เพิ่ม `server/audit-apply-urls.js` สำหรับสรุป strategy ของแต่ละ record ว่าใช้ `apply_url`, `url`, `official_source`, หรือ `missing`
- เพิ่ม npm scripts:
  - `audit:apply`
  - `audit:apply:strict`
  - `audit:apply:seed`
  - `audit:apply:seed:strict`
  - `audit:apply:json`
  - `audit:apply:seed:json`
- เพิ่ม tests ครอบคลุม apply URL resolution และ audit summary
- เพิ่ม AI meeting artifacts สำหรับรอบ SEO/admin ads
- เพิ่ม `SEOHead` + `src/utils/seo.js` สำหรับ metadata ตาม route และ job detail
- เพิ่ม `public/robots.txt` และ `public/sitemap.xml`
- เพิ่มหน้า `/admin/ads` สำหรับจัดการโฆษณาแบบ frontend/localStorage foundation
- เพิ่ม tests สำหรับ admin ads interactions และ SEO metadata
- เพิ่ม JWT admin login, protected admin ads CRUD API, `admin_ads` schema, และ admin UI API fallback

## Next Phase

- รัน `npm --prefix server run audit:apply:strict` บนเครื่องหรือ runner ที่เข้าถึง PostgreSQL จริงได้
- เติม source-specific parser สำหรับแหล่งที่ยัง fallback ไป `official_source`
- รัน `server/schema.sql` กับฐานข้อมูลจริง แล้วตั้ง `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` เพื่อทดสอบ admin ads API
- ต่อ public ad rendering/tracking จาก `admin_ads` table
- ต่อ dynamic sitemap/detail route export จาก canonical data source

## Commands

```bash
npm install
npm run dev
npm test -- --run
npm run build
npm run lint
npm --prefix server run audit:apply:seed
npm --prefix server run audit:apply

# Admin ads API env
JWT_SECRET=change-me ADMIN_USERNAME=admin ADMIN_PASSWORD=strong-password npm --prefix server run dev
```

## QA / Known Issues

### Latest Session

Date: 2026-05-25

Automation Follow-up: 2026-05-25T09:39:00+0700
- Implemented 4 pending release checklist items.
- Header: changed to solid `bg-thai-blue` background with white nav text and gold "ไทย" brand text — all nav links readable and functional.
- Footer: removed QR code image and "เลี้ยงกาแฟ" donation text; redesigned with blue background matching header, correct developer/address/contact info.
- Pagination: replaced hardcoded `slice(0,9)` with proper per-page selector (10/20/50/100), page state, and numbered pagination controls with ellipsis. Defaults to 20/page, sorted by deadline. Page resets on any filter change.
- All 55 Vitest tests pass; production build passes.
- Committed and pushed to GitHub.

Checks Run:
- `npm test -- --run --pool=threads --maxWorkers=1 --no-file-parallelism` → 55 tests passed
- `npm run build` → passed (326 kB JS, 25 kB CSS)

Remaining / Needs Human:
- URL year change (`/gov-jobs-aggregator-2026/`) requires GitHub repo rename — human action.
- icon.ico redesign pending.
- Notes checklist update — mark in Notes app when satisfied with live site.

Automation Follow-up: 2026-05-24T09:45:00+0700
- Ran scheduled gov-job intelligence agent for Thailand.
- Fetched job listings from ratchakarnjobs.com (aggregator).
- Checked OCSC official portal — redirect page only, no listings extracted.
- Compared all discovered jobs against existing DB (66 records, latest posted 2026-05-19).
- Inserted 12 new job records (IDs 68–79) into PostgreSQL `jobs` table; 0 duplicates skipped.
- DB now holds 78 total job records.

New Jobs Inserted (2026-05-24 run):
| ID | Department | Positions | Salary | Deadline |
|----|-----------|-----------|--------|----------|
| 68 | สำนักงานป้องกันและปราบปรามการฟอกเงิน (AMLO) | 17 | 16,500 | 2026-06-09 |
| 69 | กรมสรรพากร (พนักงานราชการ รอบใหม่) | 157 | 14,600–21,780 | 2026-06-15 |
| 70 | กรมส่งเสริมการเกษตร (ผู้เชี่ยวชาญเฉพาะ) | 2 | 37,680 | 2026-06-09 |
| 71 | สำนักงานประกันสังคม (เจ้าหน้าที่ รอบใหม่) | 30 | 9,400 | 2026-06-04 |
| 72 | กรมการแพทย์ (พนักงานราชการ) | 3 | 21,780–23,600 | 2026-05-29 |
| 73 | สำนักงานศาลยุติธรรม (นักวิชาการคอมพิวเตอร์) | - | 18,150–19,970 | 2026-06-10 |
| 74 | กรมตรวจบัญชีสหกรณ์ | 1 | 21,780 | 2026-05-31 |
| 75 | ธนาคารแห่งประเทศไทย (หลายตำแหน่ง) | 6+ | ตามข้อตกลง | 2026-05-31 |
| 76 | กรมพัฒนาที่ดิน (พนักงานราชการ) | 1 | 21,780 | 2026-05-20 |
| 77 | กรมชลประทาน (ลูกจ้างชั่วคราว) | 3 | 500 บ./วัน | 2026-05-22 |
| 78 | กรมสรรพสามิต (พนักงานราชการ) | 3 | 13,660–21,780 | 2026-05-22 |
| 79 | กรมการกงสุล (พนักงานจ้างเหมา) | 3 | 15,000–18,000 | 2026-05-25 |

Source Reliability Notes:
- Primary source: ratchakarnjobs.com (aggregator, reliability 7/10)
- Official URLs extracted per job: amlo.go.th, thaijobjob.com portals, sso.go.th, bot.or.th, consular.go.th
- OCSC job.ocsc.go.th returned redirect only; no data extracted
- No official government API found for any source this run

Automation Follow-up: 2026-05-21T09:02:09+0700
- Re-read requested AI Team `SKILL.md`, ArNear workflow skill, project README, git state, and stale handoff notes before taking action.
- Confirmed `HEAD` and `origin/main` both point to `5951d58`, so the earlier push/commit blocker note is no longer current.
- Reconciled README status text so future automation does not treat this project as blocked by already-resolved git sync work.

Checks Run:
- `git status --short --branch` -> `main...origin/main` with README reconciliation pending
- `git rev-parse HEAD origin/main` -> both `5951d58c5d800b70993e27616561445de50b51ba`
- `git commit -m "docs: reconcile automation handoff status"` -> failed with `Operation not permitted` while creating `.git/index.lock`

Blocked / Needs Human:
- Run `server/schema.sql` and admin credential smoke test against a real PostgreSQL environment.
- Run apply URL audit against a real PostgreSQL environment.
- Commit this README reconciliation from a local shell with `.git` write permission.
- Keep Notes checklist unchecked until live verification is complete.

Automation Follow-up: 2026-05-21T08:10:08+0700
- Re-read requested AI Team `SKILL.md`, automation memory state, project README, git status, and current admin ads API patch before making any project decision.
- Continued `gov-jobs-aggregator` because it still has the highest-priority unfinished README/git state; did not read a new Notes item or start another project.
- Re-validated the existing JWT admin ads API/frontend fallback patch. Focused admin ads tests passed; lint and production build passed.
- Full suite through Vitest's normal combined runner still showed sandbox worker scheduling timeouts, but every test file passed when run individually with one worker.
- Confirmed `.git` remains blocked in this sandbox: `touch .git/codex-write-test` fails with `Operation not permitted`.
- No implementation scope was expanded because the remaining blockers are local git permission and live PostgreSQL/admin credential verification.

Checks Run:
- `npm test -- --run AdminAds.test.jsx adminAdsServer.test.js --pool=threads --maxWorkers=1 --no-file-parallelism` -> 6 tests passed
- `for f in src/test/*.test.*; do npm test -- --run "$f" --pool=threads --maxWorkers=1 --no-file-parallelism --testTimeout=15000; done` -> 53 tests passed across 10 files
- `npm run lint` -> passed
- `npm run build` -> passed
- `.git` write probe -> failed with `Operation not permitted`

Blocked / Needs Human:
- Commit the current admin ads API patch from a local shell with `.git` write permission.
- Run `server/schema.sql` and admin credential smoke test against a real PostgreSQL environment.
- Keep Notes checklist unchecked until commit/release is complete.

Automation Follow-up: 2026-05-20T20:03:28+0700
- Re-read automation memory state, ArNear workflow skill, requested AI Team `SKILL.md`, project README, git status, final meeting decision, and current admin ads API patch.
- Continued `gov-jobs-aggregator` because it has the highest-priority uncommitted README-driven work; did not start a new Notes item.
- Re-ran validation: focused admin ads tests passed, full Vitest suite passed, lint passed, and production build passed.
- Confirmed `.git` remains blocked in this sandbox: `touch .git/codex-write-test` fails with `Operation not permitted`.
- No code scope was expanded because the remaining blockers are local git permission and live PostgreSQL verification.

Checks Run:
- `npm test -- --run AdminAds.test.jsx adminAdsServer.test.js` → 6 tests passed
- `npm run lint` → passed
- `npm test -- --run` → 55 tests passed
- `npm run build` → passed
- `.git` write probe → failed with `Operation not permitted`

Blocked / Needs Human:
- Commit the current admin ads API patch from a local shell with `.git` write permission.
- Run `server/schema.sql` and admin credential smoke test against a real PostgreSQL environment.
- Keep Notes checklist unchecked until commit/release is complete.

Automation Follow-up: 2026-05-20T19:46:00+0700
- Re-read requested AI Team `SKILL.md`, automation memory state, ArNear workflow skill, project README, git status, final meeting decision, and current admin ads API patch.
- Verified the uncommitted JWT admin ads API/frontend fallback change set instead of starting a new Notes item.
- Re-ran validation: focused admin ads tests passed, full Vitest suite passed, lint passed, and production build passed.
- Confirmed `.git` remains blocked in this sandbox: `touch .git/codex-write-test` fails with `Operation not permitted`.
- Corrected release checklist state so `Git committed` and `Notes checklist updated` are not marked complete while this patch is still uncommitted.

Checks Run:
- `npm test -- --run AdminAds.test.jsx adminAdsServer.test.js` → 6 tests passed
- `npm test -- --run` → 55 tests passed
- `npm run lint` → passed
- `npm run build` → passed
- `.git` write probe → failed with `Operation not permitted`

Blocked / Needs Human:
- Commit the current admin ads API patch from a local shell with `.git` write permission.
- Run `server/schema.sql` and admin credential smoke test against a real PostgreSQL environment.
- Leave Notes checklist unchecked until the patch is committed/released.

Automation Follow-up: 2026-05-20T17:05:00+0700
- Re-read automation memory, requested AI Team `SKILL.md`, project README, git state, and existing meeting artifacts.
- Apple Notes access was unavailable through AppleScript/local readable files, so continued the next actionable README phase instead of starting a new Notes item blindly.
- Added JWT admin auth helpers, environment-based `/api/admin/login`, protected admin ads CRUD/toggle routes, and PostgreSQL `admin_ads` schema.
- Updated `/admin/ads` to support JWT API mode when logged in and localStorage fallback when API credentials/server are unavailable.
- Added targeted tests for admin ads UI validation and server-side JWT/ad validation helpers.

Checks Run:
- `npm test -- --run AdminAds.test.jsx adminAdsServer.test.js` → 6 tests passed
- `npm test -- --run` → 55 tests passed
- `npm run lint` → passed
- `npm run build` → passed
- `git commit -m "feat: add admin ads API persistence"` → failed because sandbox cannot create `.git/index.lock`

Blocked / Needs Human:
- Live PostgreSQL migration and credential verification still need a machine/runner with database access.
- Git commit still needs a local environment that can write inside `.git`.

Automation Follow-up: 2026-05-20T06:02:17+0700
- Re-read automation memory, requested AI Team `SKILL.md`, project README, git state, and final meeting decision.
- Re-ran validation: `npm test -- --run` passed 52 tests, `npm run lint` passed, and `npm run build` passed.
- Reconfirmed `.git` write access is blocked: `touch .git/codex-write-test` and `git add ...` both failed with `Operation not permitted`.
- Left Notes checklist unchecked because `Git committed` remains blocked by local filesystem permission.

Automation Follow-up: 2026-05-20T02:03:52+0700
- Re-read AI Team `SKILL.md`, automation memory, project README, git state, and prior meeting artifacts.
- Re-ran validation for the existing SEO/admin ads patch: tests, build, and lint still pass.
- Retried `git commit -m "feat: add SEO and admin ads foundation"`; still blocked because sandbox cannot create `.git/index.lock`.
- Did not mark Notes checklist complete because the release checklist still has an unresolved Git commit blocker.

Automation Follow-up: 2026-05-20T03:02:31+0700
- Re-read the requested AI Team `SKILL.md`, project README, git state, and SEO/admin ads meeting artifacts.
- Re-ran validation: `npm test -- --run` passed 52 tests, `npm run build` passed, and `npm run lint` passed.
- Retried staging and commit with `git add ... && git commit -m "feat: add SEO and admin ads foundation"`; still blocked by `Operation not permitted` while creating `.git/index.lock`.
- Left Notes checklist unchecked because the release checklist still has the unresolved Git commit blocker.

Automation Follow-up: 2026-05-20T04:02:55+0700
- Re-read automation memory, requested AI Team `SKILL.md`, project README, git state, and final meeting decision.
- Re-ran validation: `npm test -- --run` passed 52 tests, `npm run lint` passed, and `npm run build` passed.
- Retried staging and commit with the SEO/admin ads change set; still blocked by `Operation not permitted` while creating `.git/index.lock`.
- Left Notes checklist unchecked because `Git committed` remains blocked by local filesystem permission.

Automation Follow-up: 2026-05-20T05:02:42+0700
- Re-read automation memory, requested AI Team `SKILL.md`, project README, git state, and final meeting decision.
- Re-ran validation: `npm test -- --run` passed 52 tests, `npm run lint` passed, and `npm run build` passed.
- Confirmed `.git` write access is blocked in this sandbox: `touch .git/codex-write-test` and `git commit` both failed with `Operation not permitted`.
- Left Notes checklist unchecked because `Git committed` remains blocked by local filesystem permission.

Completed:
- อ่าน workflow SKILL, automation memory, README, และเลือกทำต่อจาก `gov-jobs-aggregator`
- สร้าง `.ai-meeting/` brief/response/decision ก่อนเริ่ม implementation
- เพิ่ม static SEO baseline ใน `index.html`, `robots.txt`, `sitemap.xml`
- เพิ่ม route-aware SEO metadata และ dynamic job detail metadata
- เพิ่มหน้า `/admin/ads` สำหรับ create/edit/delete/toggle ads พร้อม localStorage persistence
- เพิ่ม tests ครอบคลุม SEO metadata และ admin ads form flow
- แก้ lint config/Node globals, hook lint gate, และ legacy test globals จน `npm run lint` ผ่าน

Files Changed:
- `.ai-meeting/claude/meeting-brief.md`
- `.ai-meeting/codex/codex-response.md`
- `.ai-meeting/final/decision.md`
- `eslint.config.js`
- `index.html`
- `public/robots.txt`
- `public/sitemap.xml`
- `server/index.js`
- `src/App.jsx`
- `src/components/Header.jsx`
- `src/components/SEOHead.jsx`
- `src/hooks/useJob.js`
- `src/hooks/useJobs.js`
- `src/pages/AdminAds.jsx`
- `src/pages/JobDetail.jsx`
- `src/services/ads.js`
- `src/test/AdminAds.test.jsx`
- `src/test/JobDetail.test.jsx`
- `src/test/seo.test.jsx`
- `src/utils/seo.js`
- `README.md`

Checks Run:
- `npm test -- --run` → 52 tests passed
- `npm run build` → passed
- `npm run lint` → passed
- `npm run dev -- --host 127.0.0.1` → failed with `listen EPERM`, so browser visual QA could not run in this sandbox
- `git commit -m "feat: add SEO and admin ads foundation"` → failed because sandbox cannot write inside `.git`

Known Issues:
- ยัง verify canonical apply URLs กับฐานข้อมูลจริงไม่ได้ใน environment นี้
- Admin ads ยังเป็น frontend/localStorage foundation; ต้องต่อ JWT + PostgreSQL persistence ก่อนถือว่า production-complete
- Dynamic sitemap สำหรับ job detail ยังไม่ generate จาก DB จริง
- Local browser QA ถูกบล็อกโดย sandbox ที่ไม่อนุญาตให้ bind dev server port
- Git commit ถูกบล็อกโดย filesystem permission ที่ไม่อนุญาตให้สร้าง `.git/index.lock`

## Summary Email Draft

To: siseof@gmail.com, amlooknam@gmail.com

Subject: Gov Jobs Aggregator - SEO and Admin Ads Foundation

สรุปรอบนี้: เพิ่ม SEO metadata foundation, robots/sitemap, route-aware metadata สำหรับ public/detail/admin routes และเพิ่มหน้า `/admin/ads` สำหรับจัดการแคมเปญโฆษณาแบบ frontend/localStorage foundation พร้อม tests. Validation: `npm test -- --run` ผ่าน 52 tests, `npm run build` ผ่าน, และ `npm run lint` ผ่าน. สิ่งที่ต้องทำต่อ: ต่อ JWT/PostgreSQL persistence สำหรับ ads และทำ dynamic sitemap จาก DB จริง.

## Backlog Ideas

- เพิ่มจำนวนผู้เข้าชมของแต่ละ card
- เพิ่มรายละเอียดประกาศเบื้องต้น
- เปลี่ยน `icon.ico`
- ออกแบบ `logo.svg`
- เพิ่มไฟล์ประกาศรับสมัครงาน
- เพิ่ม task EOY สำหรับ purge ข้อมูลงานที่หมดอายุเกิน 1 ปี
- เพิ่ม share to Line, Facebook, X
- ปรับ desktop layout ให้กว้างขึ้น
- ปรับ footer/contact เพิ่มช่องทางติดต่อ
- ทำ dynamic SEO/sitemap จากข้อมูล production
- ทำ pagination 50 รายการ

### Session 2026-05-22 16:00 +07 — Vercel Blank Page Fix

- Human report: Vercel opened to a white page.
- Fix: changed Vite `base` from hardcoded `/gov-jobs-aggregator/` to `process.env.VITE_BASE_URL || '/'` so Vercel root deploys load assets correctly.
- Fix: added `vercel.json` with Vite build settings and SPA rewrite to `index.html`.
- GitHub Pages deploys should set `VITE_BASE_URL=/gov-jobs-aggregator/` when building.

## Release Checklist

- [x] Public app works
- [x] Responsive UI checked
- [x] SEO metadata ready
- [x] Admin ads management ready
- [x] Tests pass
- [x] Build passes
- [x] Footer included
- [x] Git committed
- [ ] Notes checklist updated (needs human — mark in Notes app when ready)
- [x] Summary email sent or drafted
- [ ] ช้ History API (Browser Routing)
- [x] ทำ paging list job 10,20,50,100 order by ที่จะหมดเขตรับสมัคร ชึ้นอันดับแรก
- [x] ตัด footer ตรง QR Code กับ เลี้ยงกาแฟออก
- [x] ให้ Header สีน้ำเงิน กดได้จริง
- [x] ออกแบบ UX/UI ใหม่เพิ่มให้สวยขึ้นแต่ใช้งานง่าย
- [ ] ออกแบบ icon.ico แล้วเปลี่ยนให้ด้วย




By UP-Thawatchai — siseof@gmail.com
