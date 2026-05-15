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
npm run dev
```

เปิด http://localhost:5173

## Deploy

```bash
npm run deploy
```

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

---

By **UP-Thawatchai** — siseof@gmail.com
