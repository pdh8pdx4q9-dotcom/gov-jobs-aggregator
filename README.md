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
npm test           # run 43 unit tests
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

ให้กดที่ card แล้วเด้งไปหน้ารายละเอียด ไม่ต้องกดได้แค่หัวข้อ

## Latest Session Update

### Date
2026-05-19

### Completed
- ปรับ `JobCard` ให้กดได้ทั้ง card เพื่อเข้าไปหน้า detail ของตำแหน่งงาน
- แยก interactive zone ของปุ่ม Wishlist ออกจากลิงก์หลัก เพื่อไม่ให้ nested interaction ชนกัน
- เพิ่ม test ตรวจสอบว่าการ์ดมีลิงก์ทั้งใบไปยัง `#/job/:id`

### Files Changed
- `src/components/JobCard.jsx`
- `src/test/JobCard.test.jsx`
- `README.md`

### Tests
- Command: `npm test -- --run src/test/JobCard.test.jsx`
- Result: 15 tests passed
- Command: `npm test -- --run src/test/Home.test.jsx src/test/JobDetail.test.jsx`
- Result: 3 tests passed
- Command: `npm run build`
- Result: passed

### Bugs Found
- เดิมคลิกได้เฉพาะชื่อหัวข้อ ทำให้ touch target บนมือถือแคบเกินไปและ UX ไม่สอดคล้องกับ card layout

### Security Notes
- ไม่มีการเพิ่ม external surface ใหม่
- ปุ่ม Wishlist ยังแยกจาก navigation action ชัดเจน ลดโอกาสคลิกผิด

### Next Step
- เช็คว่า Favorites page ใช้งานกับข้อมูลจากฐานข้อมูลจริงครบหรือยัง

### Session 8 — 2026-05-19 (Favorites DB Sync)
- Frontend: หน้า Favorites เปลี่ยนจากการ filter `JOBS` mock โดยตรง ไปใช้รายการจาก `useJobs()` แล้ว intersect กับ favorite IDs
- UX: เพิ่ม loading state, source badge `🗄️ DB`, และ offline warning บนหน้า Wishlist ให้สอดคล้องกับหน้า Home
- Tests: เพิ่ม `src/test/Favorites.test.jsx` ครอบคลุมกรณี favorite จาก API/DB และกรณี offline fallback ที่ไม่มีรายการตรงกับ saved IDs
- Status: ✅ Favorites รองรับรายการที่มาจากฐานข้อมูลจริงแล้ว

## Latest Session Update

### Date
2026-05-19

### Completed
- ปรับหน้า Favorites ให้ใช้ข้อมูลตำแหน่งจาก API/ฐานข้อมูลจริงแทน mock data
- เพิ่มสถานะ loading และ badge แหล่งข้อมูล/offline บนหน้า Wishlist
- เพิ่ม test ยืนยันว่า favorite จาก DB render ได้ และ fallback offline ยังแสดง empty state ถูกต้อง

### Files Changed
- `src/pages/Favorites.jsx`
- `src/test/Favorites.test.jsx`
- `README.md`

### Tests
- Command: `npm test -- --run src/test/Favorites.test.jsx`
- Result: passed (2 tests)
- Command: `npm test`
- Result: passed (39 tests)
- Command: `npm run build`
- Result: passed

### Bugs Found
- หน้า Favorites เดิมหา favorite ได้เฉพาะรายการใน mock `JOBS` ทำให้ตำแหน่งที่ crawl เข้า PostgreSQL ใหม่ไม่แสดง แม้ผู้ใช้จะกดบันทึกไว้แล้ว

### Security Notes
- ไม่มี endpoint ใหม่และไม่มีการขยาย permission surface
- ยังคงใช้ read-only client fetch เหมือนหน้า public อื่น ๆ

### Next Step
- พิจารณาให้หน้า related jobs ใน Job Detail ใช้ข้อมูลจากฐานข้อมูลจริงแทน mock เพื่อให้รายการแนะนำสอดคล้องกับงานที่ crawl ล่าสุด

### Session 9 — 2026-05-19 (Related Jobs DB Sync)
- Frontend: หน้า `JobDetail` ดึง related jobs ผ่าน `useJobs()` ตาม category ของตำแหน่งปัจจุบัน แทนการ filter จาก `JOBS` mock โดยตรง
- UX: เพิ่ม loading state, source badge `🗄️ DB`, และ offline warning ใน section งานที่เกี่ยวข้อง
- Hook: `useJobs` รองรับ `enabled` เพื่อเลี่ยง fetch ก่อนรู้ category และนำกลับใช้ต่อใน flow อื่นได้
- Tests: ปรับ `src/test/JobDetail.test.jsx` ให้ยืนยันว่ารายการแนะนำมาจาก API response จริง
- Status: ✅ Related jobs สอดคล้องกับข้อมูล crawl ล่าสุดแล้ว

## Latest Session Update

### Date
2026-05-19

### Completed
- ปรับหน้า Job Detail ให้รายการแนะนำในหมวดเดียวกันใช้ข้อมูลจาก API/ฐานข้อมูลจริง
- เพิ่มสถานะ loading, badge แหล่งข้อมูล, และ offline warning ใน related jobs section
- เพิ่ม `enabled` option ใน `useJobs` เพื่อคุม conditional fetch
- อัปเดต test ยืนยันว่า related jobs render จาก API ได้ถูกต้อง

### Files Changed
- `src/hooks/useJobs.js`
- `src/pages/JobDetail.jsx`
- `src/test/JobDetail.test.jsx`
- `README.md`

### Tests
- Command: `npm test -- --run src/test/JobDetail.test.jsx`
- Result: passed (2 tests)
- Command: `npm test`
- Result: passed (39 tests)
- Command: `npm run build`
- Result: passed

### Bugs Found
- related jobs เดิมในหน้า detail อิง mock data ทำให้รายการแนะนำไม่ตรงกับฐานข้อมูลที่ crawl ล่าสุด

### Security Notes
- ไม่มี endpoint ใหม่และไม่มีการเพิ่ม permission surface
- ยังคงใช้ read-only fetch และ fallback offline แบบเดียวกับหน้า public อื่น

### Next Step
- ตรวจสอบว่าหน้า source/apply CTA ของตำแหน่งที่ crawl มาใหม่พาไปยังหน้าประกาศจริงครบทุกแหล่งหรือยัง

### Session 10 — 2026-05-19 (Validation Sweep)
- Review: อ่าน README และสถานะงานค้างของโปรเจกต์ พบว่า flow หลักที่เพิ่งแก้คือ card click, favorites DB sync, related jobs DB sync
- Validation: รัน `npm test` เต็มชุดแล้วผ่าน 39/39 tests
- Validation: รัน `npm run build` แล้วผ่าน
- Docs: อัปเดต Quick Start ให้จำนวน unit tests ตรงกับสถานะจริง
- Status: ✅ Current branch state พร้อมให้รีวิวหรือ commit ต่อ

## Latest Session Update

### Date
2026-05-19

### Completed
- ตรวจสอบโปรเจกต์ตาม workflow แล้วเลือก `gov-jobs-aggregator` เป็นโปรเจกต์ที่มีงานค้างและ uncommitted changes ชัดที่สุด
- รัน validation เต็มชุดเพื่อยืนยันว่าชุดแก้ล่าสุดยังไม่แตก
- อัปเดต README ให้จำนวน tests และสถานะ session ล่าสุดตรงกับของจริง

### Files Changed
- `README.md`

### Tests
- Command: `npm test`
- Result: passed (39 tests)
- Command: `npm run build`
- Result: passed

### Bugs / Risks
- ยังไม่ได้ตรวจเช็คปลายทาง `apply/source URL` ของทุกแหล่ง crawl จริงแบบ end-to-end
- ไม่สามารถเปิด Apple Notes จาก sandbox นี้ได้ จึงใช้สถานะใน workspace/README เป็นแหล่ง truth ของรอบนี้

### Security Notes
- ไม่มี secret ใหม่หรือการขยาย API surface
- สถานะปัจจุบันยังเป็น public read-only fetch + external links แบบ `noopener noreferrer`

### Next Step
- ตรวจสอบและ normalize ลิงก์สมัครของตำแหน่งที่ crawl ใหม่แต่ละแหล่ง เพื่อให้ CTA พาไปหน้าประกาศจริงสม่ำเสมอ

### Session 11 — 2026-05-19 (Apply Link Safety + Card Category Fix)
- Frontend: แยก utility `src/utils/jobLinks.js` เพื่อ sanitize ลิงก์สมัครและ fallback ไป official source URL เมื่อ `job.url` ไม่ปลอดภัยหรือไม่สมบูรณ์
- Security: ป้องกัน `javascript:` และ URL schema ที่ไม่ใช่ `http/https` ก่อน render external apply CTA
- UI: แก้ category color mapping ใน `JobCard` ให้ตรงกับข้อมูลจริง (`edu`, `hospital`, `police`, `judge`) ทำให้ทุกหมวดแสดงสีถูกต้อง
- Tests: เพิ่ม `src/test/jobLinks.test.js` และเพิ่มเคสใน `src/test/JobDetail.test.jsx` สำหรับ unsafe URL fallback
- Status: ✅ CTA ปลอดภัยขึ้นและการ์ดทุกหมวด render theme ถูกต้อง

## Latest Session Update

### Date
2026-05-19

### Completed
- เพิ่ม URL sanitization/fallback สำหรับปุ่มสมัครในหน้า Job Detail
- เพิ่ม unit tests ครอบคลุมเคส direct URL ไม่ปลอดภัยและ fallback ไป official source
- แก้ `JobCard` category color mapping ที่ key ไม่ตรงกับข้อมูลจริงบางหมวด

### Files Changed
- `src/utils/jobLinks.js`
- `src/pages/JobDetail.jsx`
- `src/test/jobLinks.test.js`
- `src/test/JobDetail.test.jsx`
- `src/components/JobCard.jsx`
- `README.md`

### Tests
- Command: `npm test`
- Result: passed (42 tests)
- Command: `npm run build`
- Result: passed

### Bugs / Risks
- crawler ยังอาจส่งลิงก์ระดับ landing page ของแหล่งรวมงานบางเว็บ ไม่ใช่หน้ากรอกใบสมัครโดยตรงทุกเคส
- ยังไม่ได้ทำ end-to-end verification กับฐานข้อมูลจริงหรือ browser navigation จริงจาก sandbox นี้

### Security Notes
- apply CTA อนุญาตเฉพาะ `http/https` URLs เท่านั้น
- เมื่อ direct URL ใช้ไม่ได้ ระบบจะ fallback ไป official source ที่รู้จักแทนการปล่อยลิงก์เสี่ยงออกไป

### Next Step
- ย้าย source-domain mapping ไปชั้น crawler/API เพื่อให้ DB เก็บ canonical apply URL ตั้งแต่ต้นทาง

### Session 12 — 2026-05-19 (Validation + Handoff Note)
- Review: อ่าน README และสถานะ git ของ `gov-jobs-aggregator` เพื่อยืนยันว่าชุดแก้ล่าสุดตรงกับงานค้างในโปรเจกต์นี้
- Validation: รัน `npm test -- --run` แล้วผ่าน 42/42 tests
- Validation: รัน `npm run build` แล้วผ่าน
- Handoff: ยืนยันว่า priority ถัดไปยังเป็นการตรวจปลายทางลิงก์สมัครจริงแบบ end-to-end และย้าย canonical apply URL logic ไปฝั่ง crawler/API
- Status: ✅ Current local state พร้อมให้ทำ integration ต่อหรือ commit ภายหลัง

## Latest Session Update

### Date
2026-05-19

### Completed
- ตรวจสถานะโปรเจกต์ตาม workflow แล้ว confirm ว่า `gov-jobs-aggregator` ยังเป็นงานค้างหลักของ workspace
- รัน validation ซ้ำหลังชุดแก้ล่าสุดเพื่อยืนยันว่าทั้ง tests และ production build ยังผ่าน
- บันทึก handoff note ใน README สำหรับรอบถัดไป

### Files Changed
- `README.md`

### Tests
- Command: `npm test -- --run`
- Result: passed (42 tests)
- Command: `npm run build`
- Result: passed

### Bugs / Risks
- ยังไม่ได้ verify ว่าลิงก์สมัครจากข้อมูล crawl จริงพาไป landing/apply page ถูกต้องทุกแหล่ง
- ไม่สามารถเปิด Apple Notes จาก sandbox นี้ได้ จึงอิง workspace state และ README เป็นหลัก

### Security Notes
- ไม่มี secret ใหม่หรือ endpoint ใหม่
- apply URL safety ยังอาศัย frontend sanitization และ source fallback เป็นหลัก

### Next Step
- ตรวจลิงก์สมัครจริงรายแหล่งด้วยข้อมูล crawl ล่าสุด และค่อยย้าย canonical URL normalization ไปฝั่ง crawler/API

### Session 13 — 2026-05-19 (Canonical Apply URL Backend)
- Backend: เพิ่ม `server/jobLinks.js` สำหรับ sanitize/normalize apply URL ที่ crawler และ API ใช้ร่วมกัน
- Database: เพิ่ม `apply_url` ใน schema และให้ crawler ทำ `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` ก่อน insert เพื่อรองรับ DB เดิม
- Crawler: บันทึก canonical `apply_url` พร้อมข้อมูล job ใหม่ แทนให้ frontend แก้ URL ตอน render อย่างเดียว
- API: `GET /api/jobs` และ `GET /api/jobs/:id` เติม `apply_url` ใน response แม้ข้อมูลเก่ายังไม่มี column value
- Frontend: `getApplyUrl()` อ่าน `job.apply_url` ก่อน fallback ไป `job.url` และ official source
- Tests: เพิ่ม coverage ให้ canonical `apply_url` ชนะ raw URL
- Status: ✅ Apply CTA logic ย้ายเข้าชั้น crawler/API แล้ว

## Latest Session Update

### Date
2026-05-19

### Completed
- วิเคราะห์ workspace/Notes แล้วเลือกทำต่อที่ `gov-jobs-aggregator` เพราะมีงานค้างและตรงกับไอเดียเว็บรวมงานราชการ
- ย้าย canonical apply URL normalization ไปฝั่ง backend/crawler
- เพิ่ม schema support สำหรับ `apply_url` และ migration guard ใน crawler
- อัปเดต frontend/test ให้ใช้ `apply_url` จาก API ก่อน raw `url`

### Files Changed
- `server/jobLinks.js`
- `server/index.js`
- `server/crawl-2026-05-19.js`
- `server/schema.sql`
- `src/utils/jobLinks.js`
- `src/test/jobLinks.test.js`
- `src/test/JobDetail.test.jsx`
- `README.md`

### Tests
- Command: `npm test -- --run src/test/jobLinks.test.js src/test/JobDetail.test.jsx`
- Result: passed (6 tests)
- Command: `npm test`
- Result: passed (43 tests)
- Command: `npm run build`
- Result: passed

### Bugs / Risks
- ยังไม่ได้รัน crawler กับ PostgreSQL จริงในเครื่องนี้ จึงยังไม่ได้ยืนยันว่า apply URL ที่บันทึกใหม่ตรงทุก record หลัง ingest
- บางแหล่งรวมงานยังมี canonical fallback เป็นหน้า source หลัก ถ้าไม่มี direct URL ที่เชื่อถือได้

### Security Notes
- Backend และ frontend อนุญาตเฉพาะ `http/https` สำหรับ external apply URL
- Unsafe URL เช่น `javascript:` จะถูกตัดทิ้งก่อนส่ง/แสดงผล แล้ว fallback ไป official source ที่รู้จัก

### Next Step
- รัน crawler กับ PostgreSQL จริง แล้ว audit records ที่ `apply_url` ยังเป็น fallback source page เพื่อเติม parser รายแหล่งให้ละเอียดขึ้น
