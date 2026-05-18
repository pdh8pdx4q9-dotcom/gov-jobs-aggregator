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
npm test           # run 33 unit tests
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

## All Phases Complete ✅

---

By **UP-Thawatchai** — siseof@gmail.com
