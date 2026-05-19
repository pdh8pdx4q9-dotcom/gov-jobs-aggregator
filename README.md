# 🏛️ รวมงานราชการไทย

**ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศในที่เดียว**

🔗 **Live:** https://upthawatchai.github.io/gov-jobs-aggregator/
🐙 **GitHub:** https://github.com/UPThawatchai/gov-jobs-aggregator

---

## Features

- 🔍 **ค้นหา** — ค้นจากชื่อตำแหน่ง หน่วยงาน หรือกระทรวง
- 🗂️ **Filter หมวด** — ราชการกลาง, ท้องถิ่น, รัฐวิสาหกิจ, การศึกษา, สาธารณสุข, ตำรวจ/ทหาร, ตุลาการ
- 🗺️ **Filter ภูมิภาค** — กลาง, เหนือ, อีสาน, ใต้, ตะวันออก, ตะวันตก
- 📅 **เรียงลำดับ** — หมดเขตใกล้สุด, ล่าสุด, อัตราว่างมากสุด
- ⚡ **แสดงสถานะ** — เปิดรับ / ใกล้หมดเขต / ปิดรับแล้ว
- ★ **Wishlist** — บันทึกตำแหน่งที่สนใจ (localStorage)
- 🌐 **แหล่งสมัคร** — ลิงค์เว็บไซต์ทางการพร้อมเคล็ดลับ
- 🔔 **แจ้งเตือนอีเมล** — ลงทะเบียนรับแจ้งเตือนตำแหน่งใหม่ (UI placeholder)
- 📱 **Responsive** — ใช้งานได้ทุกขนาดหน้าจอ

---

## Stack

- **Frontend:** React 19 + Vite + TailwindCSS 3 + React Router 7 (HashRouter)
- **Storage:** localStorage (favorites)
- **Deployment:** GitHub Pages via gh-pages

---

## Quick Start

```bash
npm install
npm run dev        # localhost:5173
npm test           # run 47 unit tests
npm run deploy     # build + push to GitHub Pages
```

เปิด http://localhost:5173

---

## หมวดงาน

| หมวด | ตัวอย่างหน่วยงาน |
|------|----------------|
| ราชการส่วนกลาง | ก.พ., กรมทางหลวง, กรมพัฒนาชุมชน |
| ท้องถิ่น | อบต., เทศบาล, อบจ. |
| รัฐวิสาหกิจ | PEA, MEA, การรถไฟ, ออมสิน |
| การศึกษา | มหาวิทยาลัย, สพฐ. |
| สาธารณสุข | โรงพยาบาล, สธ. |
| ตำรวจ/ทหาร | สำนักงานตำรวจแห่งชาติ, กองทัพบก |
| ตุลาการ | ศาลยุติธรรม, อัยการ |

---

## Session Log

### Session 1 — 2026-05-15
- Setup: React + Vite + TailwindCSS + React Router (HashRouter)
- Built: Home (search + filter + sort + card grid), JobDetail, Favorites, Sources pages
- Built: 20 job listings with realistic data, 10 official source links
- Built: useFavorites hook with localStorage persistence
- Built: StatusBadge (open/soon/closed), category pills, region filter
- Deployed: GitHub Pages
- Status: ✅ Phase 1 complete

### Session 2 — 2026-05-16
- Expanded: 20 → 50 job listings (all 7 categories, all regions, 1,000+ อัตราว่าง)
- Added: `/notify` page — Email Notification subscribe UI
  - Email validation, category multi-select, region picker, frequency toggle (daily/weekly/instant)
  - Success confirmation with settings summary
- Updated: Home Hero — total jobs count + total vacancy slots stat
- Header: added 🔔 แจ้งเตือน nav link
- Deployed: GitHub Pages
- Status: ✅ Phase 2 complete

### Session 3 — 2026-05-18
- Phase 4 QA: 33 unit tests (Vitest + @testing-library/react), all passing
  - `jobs.test.js` — 17 cases: data integrity, getDaysLeft (fake timers), getStatus (open/soon/closed)
  - `JobCard.test.jsx` — 14 cases: renders title/department/location/salary/positions, status badges, Hot badge, Wishlist star, toggle callback
  - `useFavorites.test.jsx` — 7 cases: toggle add/remove, isFav, multi-item, localStorage persistence
- Phase 5 UX/UI:
  - Wishlist count badge on Header (red bubble)
  - Page fade-in animation (`page-in`) on all pages
  - `active:scale-95` tap feedback on JobCard star button
- Phase 6: Footer already standard-compliant (QR, name, coffee note, address)
- Status: ✅ Phase 3–6 complete

### Session 4 — 2026-05-18
- Color polish: Hero section ใส่ gradient Thai blue + blob decorations + stat pills
- JobCard: colored left border แยกตาม category (blue=ราชการส่วนกลาง, green=ท้องถิ่น, purple=รัฐวิสาหกิจ, amber=การศึกษา, rose=สาธารณสุข, slate=ตำรวจ/ทหาร, indigo=ตุลาการ)
- Ad placeholder: 2 จุด — top banner (dashed gray) + mid-page banner (amber) หลังการ์ดที่ 9
- Status: ✅ Session 4 complete

### Session 5 — 2026-05-18 (Phase 5: PostgreSQL Backend)
- Backend: Express API server (`server/`) + PostgreSQL schema (`server/schema.sql`)
- Seed: 50 job listings migrated from mock data → PostgreSQL via `server/seed.js`
- API: `GET /api/jobs` with search, category, region, sort query params
- Frontend: fetch จาก `/api/jobs` แทน import mock data โดยตรง
- Dev: `.env` สำหรับ DB credentials (ไม่ commit)
- Status: ✅ Phase 5 complete

### Session 6 — 2026-05-19 (Detail Page Data Fix)
- Frontend: `JobDetail` เปลี่ยนไปดึงข้อมูลจาก `GET /api/jobs/:id` ก่อน แล้ว fallback เป็น mock data เมื่อ API ใช้งานไม่ได้
- CTA: ปุ่ม `สมัครที่เว็บไซต์ต้นสังกัด` ใช้ลิงก์จากตำแหน่งงานจริงก่อน และ fallback ไป official source URL เมื่อไม่มี direct URL
- Safety: normalize ฟิลด์จากฐานข้อมูล (`id`, `positions`, `tags`, `url`) ก่อน render เพื่อลดปัญหา data shape ไม่ตรง
- Tests: เพิ่ม `src/test/JobDetail.test.jsx` ครอบคลุมทั้ง API success และ offline fallback
- Build: `npm test` = 35 ผ่าน, `npm run build` ผ่าน
- Status: ✅ Detail flow พร้อมรองรับข้อมูล crawl ใหม่

## All Phases Complete ✅

---

## Agent Crawl Log

### Scheduled Run — 2026-05-19 09:45

**Agent:** Government Job Intelligence Agent (automated daily run)

**Infrastructure created this run:**
- Extended `jobs` table: added `province`, `employment_type`, `contact_info`, `pdf_url`, `source_hash`, `raw_source`, `qualification`
- New table `crawl_sources` — 10 official sources registered (ocsc.go.th, doe.go.th, moph.go.th, ratchakitcha.soc.go.th, etc.)
- New table `crawl_logs` — tracks per-run stats
- New table `dedup_hashes` — SHA256-based deduplication

**Sources crawled:**
| Source | Type | Reliability |
|--------|------|-------------|
| ratchakarnjobs.com | html aggregator | 7/10 |
| สมัครงานราชการ.com | html aggregator | 6/10 |
| mea.or.th | official SOE | 9/10 |

**Results:**
- Jobs found: 16
- Jobs inserted: 16 ✅
- Jobs skipped (dup): 0
- Run duration: 87ms

**New jobs added today (16 ตำแหน่ง, 1,082 อัตรา):**

| หน่วยงาน | อัตรา | หมดเขต |
|----------|-------|--------|
| กระทรวงสาธารณสุข | 243 | 17 มิ.ย. 69 |
| สำนักการแพทย์ กรุงเทพมหานคร | 393 | 19 พ.ค. 69 |
| การไฟฟ้านครหลวง (MEA) | 206 | (ปิดรับแล้ว) |
| กรมธนารักษ์ | 69 | 28 พ.ค. 69 |
| สำนักงาน กกต. | 36 | 15 มิ.ย. 69 |
| กรมการจัดหางาน | 18 | 11 มิ.ย. 69 |
| สถาบันการบินพลเรือน | 23 | 19 พ.ค. 69 |
| หน่วยบัญชาการไซเบอร์ทหาร | 13 | 20 พ.ค. 69 |
| กรมการพัฒนาชุมชน | 14 | 19 พ.ค. 69 |
| สำนักงานนโยบายและแผนการขนส่ง (สนข.) | 15 | 23 มิ.ย. 69 |
| กระทรวงคมนาคม (พิเศษ) | 10 | 23 มิ.ย. 69 |
| กรมกิจการผู้สูงอายุ | 20 | 25 พ.ค. 69 |
| กระทรวงยุติธรรม | 10 | 21 พ.ค. 69 |
| กรมเจ้าท่า | 9 | 20 พ.ค. 69 |
| การรถไฟแห่งประเทศไทย | 5 | 20 พ.ค. 69 |
| สำนักงานป้องกันยาเสพติด | 8 | 20 พ.ค. 69 |

**Database totals after run:**
- Total jobs: **66** (เพิ่มจาก 50)
- Total vacancies: **2,432 อัตรา**
- Categories: central 23, hospital 11, soe 11, police 5, judge 6, edu 5, local 5

ให้คลิกที่ปุ่ม สมัครที่เว็บไซต์ต้นสังกัด แล้ว redirect to หน้าที่กรอกใบสมัครงาน หรือหน้ารายละเอียดตำแหน่งที่เปิดรับเลบ 

---

By **UP-Thawatchai** — siseof@gmail.com

## Latest Session Update

### Date
2026-05-19

### Completed
- แก้หน้า job detail ให้ใช้ข้อมูลจาก API ตาม `id`
- ทำให้ปุ่มสมัคร redirect ไป URL ของประกาศจริงหรือ official source fallback
- เพิ่ม automated tests สำหรับ detail page behavior

### Files Changed
- `src/hooks/useJob.js`
- `src/pages/JobDetail.jsx`
- `src/test/JobDetail.test.jsx`
- `README.md`

### Tests
- Command: `npm test`
- Result: 35 tests passed
- Command: `npm run build`
- Result: passed

### Bugs Found
- หน้า detail เดิมอ่านจาก mock data อย่างเดียว ทำให้รายการที่ crawl เพิ่มจาก DB เปิดไม่ขึ้น
- ปุ่มสมัครพึ่งพา `job.url` ตรง ๆ โดยไม่มี fallback ไป official source

### Security Notes
- ไม่มีการเพิ่ม secret หรือเปลี่ยนแปลง `.env`
- External link ยังคงใช้ `target="_blank"` พร้อม `rel="noopener noreferrer"`

### Next Step
- ปรับหน้า Home/hero stats ให้สะท้อนจำนวนงานจากฐานข้อมูลจริงแทน mock data คงที่

### Session 7 — 2026-05-19 (Live Home Stats)
- Backend: `GET /api/jobs` ส่ง `stats` กลับมาพร้อมรายการงาน โดยรวม `totalJobs`, `openJobs`, `totalPositions`, `latestUpdate` จาก PostgreSQL
- Frontend: หน้า Home ใช้ตัวเลข summary จาก API/DB ใน hero stats แทน `JOBS` mock คงที่
- Fallback: เมื่อ API ใช้งานไม่ได้ `useJobs` จะคำนวณ stats จาก mock data เพื่อคง UX offline
- Tests: เพิ่ม `src/test/Home.test.jsx` ยืนยันว่าหน้า Home render ตัวเลขรวมจาก API และ badge DB ได้ถูกต้อง
- Status: ✅ Home summary sync กับข้อมูล crawl ล่าสุดแล้ว

## Latest Session Update

### Date
2026-05-19

### Completed
- เพิ่ม summary stats จาก backend สำหรับจำนวนงานรวม งานที่ยังเปิดรับ อัตรารวม และวันที่อัปเดตล่าสุด
- เปลี่ยน hero บนหน้า Home ให้ใช้ตัวเลขจากฐานข้อมูลจริงแทน mock คงที่
- เพิ่ม test ครอบคลุมการ render live stats บนหน้า Home

### Files Changed
- `server/index.js`
- `src/hooks/useJobs.js`
- `src/pages/Home.jsx`
- `src/test/Home.test.jsx`
- `README.md`

### Tests
- Command: `npm test`
- Result: 36 tests passed
- Command: `npm run build`
- Result: passed

### Bugs Found
- หน้า Home เคยโชว์ตัวเลขรวมจาก mock data 50 รายการ แม้ฐานข้อมูล crawl เพิ่มเป็น 66 รายการแล้ว

### Security Notes
- ยังใช้ query แบบ parameterized เหมือนเดิม
- ไม่มีการเพิ่ม secret หรือขยาย surface ของ admin/API

### Next Step
- ตรวจสอบหน้า Favorites ให้รองรับรายการที่มาจากฐานข้อมูลจริง ไม่ใช่เฉพาะ mock `JOBS`

## Backlog Ideas

เพิ่มจำนวนผู้เข้าชมของแต่ละ card ที่รับสมัครงาน 
รายละเอียดประกาศเบื้องต้น
change icon.ico
ออกแบบ logo.svg
เพิ่มไฟล์ประกาศรับสมัครงาน
เพิ่ม task eom (end of year) เพื่อ run purge delete data ของการรับสมัครที่หมดอายุเกิน 1 ปี
เพิ่มปุ่ม share to line, facebook, X
ถ้าเปิดด้วย computer ให้ ui กว้าง กับ ยาวกว่านี้
เปลี่ยน footer เปลี่ยนเป็น contact และเพิ่มช่องทางการติดต่อ address
ทำ SEO เพิ่มเติมแบบ Advance สำหรับ production
ทำ Pagging 50 รายการรับสมัคร

## Latest Session Update

### Date
2026-05-19

### Completed
- ตรวจสอบ branch state ของ `gov-jobs-aggregator` แล้วเลือกปิดงานค้างฝั่ง canonical apply URL audit ก่อนเริ่ม feature ใหม่
- เพิ่ม script audit ฝั่ง `server/` สำหรับสรุปว่าแต่ละงานใช้ `apply_url`, `url`, หรือ fallback strategy แบบใด
- เพิ่ม npm scripts แบบ strict เพื่อให้เครื่องที่เข้าถึง DB จริง fail ได้ทันทีเมื่อยังมี fallback/missing apply URLs
- รัน validation เต็มชุดและลองรัน audit กับ DB จริงใน environment นี้เพื่อเช็ก blocker ให้ชัด

### Files Changed
- `server/jobLinks.js`
- `server/package.json`
- `server/audit-apply-urls.js`
- `src/test/jobLinks.test.js`
- `src/test/auditApplyUrls.test.js`
- `README.md`

### Tests
- Command: `npm test -- --run`
- Result: passed (47 tests)
- Command: `npm run build`
- Result: passed
- Command: `npm --prefix server run audit:apply:seed`
- Result: passed (`url: 50`, no fallback or missing apply URLs in seed data)
- Command: `npm --prefix server run audit:apply`
- Result: failed in this sandbox with `EPERM` while accessing PostgreSQL

### Bugs / Risks
- environment นี้บล็อกการเข้าถึง PostgreSQL จริง (`EPERM`) จึงยืนยันได้เฉพาะ seed data และ logic-level tests
- README มี session history เก่าหลายรอบต่อท้ายกันอยู่แล้ว ควร clean up เพิ่มถ้าจะใช้เป็นเอกสาร handoff หลักระยะยาว

### Security Notes
- External apply URL ยังถูก sanitize ให้เหลือเฉพาะ `http/https`
- Audit script ช่วยจับ record ที่ตกไปใช้ `official_source` หรือ `missing` ก่อนปล่อยงาน crawl ใหม่

### Next Step
- บนเครื่อง/runner ที่เข้าถึง PostgreSQL ได้ ให้รัน `npm --prefix server run audit:apply:strict` แล้วเติม source-specific parser สำหรับแหล่งที่ยัง fallback
