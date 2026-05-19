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
- งานรอบนี้ปิด handoff ฝั่ง apply URL audit แล้ว แต่ยังไม่สามารถ audit DB จริงใน sandbox นี้ได้เพราะสิทธิ์ environment บล็อก PostgreSQL

## Production Modules

- Public app: Home, Job Detail, Favorites, Sources, Notify
- Search/filter/sort: keyword, category, region, sort by recency/deadline/positions
- Job data layer: `GET /api/jobs`, `GET /api/jobs/:id`, PostgreSQL schema, seed data
- Crawl/apply URL normalization: canonical `apply_url`, fallback strategy, audit tooling
- Shared UI: header, hero stats, badges, cards, loading/empty/error states, footer
- SEO foundation: deployed static app, detail routing, metadata foundation ยังต้องต่อยอด production SEO
- Admin area: ยังไม่เริ่ม
- Ads management: ยังไม่เริ่ม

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

## Next Phase

- รัน `npm --prefix server run audit:apply:strict` บนเครื่องหรือ runner ที่เข้าถึง PostgreSQL จริงได้
- เติม source-specific parser สำหรับแหล่งที่ยัง fallback ไป `official_source`
- เริ่มวาง admin ads management และ production SEO phase

## Commands

```bash
npm install
npm run dev
npm test -- --run
npm run build
npm --prefix server run audit:apply:seed
npm --prefix server run audit:apply
```

## QA / Known Issues

### Latest Session

Date: 2026-05-19

Completed:
- ตรวจ branch state แล้วเลือกปิดงานค้างฝั่ง canonical apply URL audit
- เพิ่ม shared resolution strategy ใน `server/jobLinks.js`
- เพิ่ม audit script และ strict npm scripts ฝั่ง `server/`
- รัน validation เต็มชุดและยืนยัน blocker ของ PostgreSQL ใน environment นี้

Files Changed:
- `server/jobLinks.js`
- `server/package.json`
- `server/audit-apply-urls.js`
- `src/test/jobLinks.test.js`
- `src/test/auditApplyUrls.test.js`
- `README.md`

Checks Run:
- `npm test -- --run` → 47 tests passed
- `npm run build` → passed
- `npm --prefix server run audit:apply:seed` → passed (`url: 50`, no fallback or missing apply URLs in seed data)
- `npm --prefix server run audit:apply` → failed with `EPERM` because PostgreSQL access is blocked in this sandbox

Known Issues:
- ยัง verify canonical apply URLs กับฐานข้อมูลจริงไม่ได้ใน environment นี้
- README เดิมถูกย่อใหม่เพื่อ handoff ที่อ่านง่ายขึ้น; ถ้าต้องเก็บ changelog ย้อนหลังละเอียด ควรแยกไปไฟล์ release notes
- Admin ads management และ advanced SEO ยังไม่ถูกทำ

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
- ทำ advanced SEO สำหรับ production
- ทำ pagination 50 รายการ

## Release Checklist

- [x] Public app works
- [x] Responsive UI checked
- [ ] SEO metadata ready
- [ ] Admin ads management ready
- [x] Tests pass
- [x] Build passes
- [x] Footer included
- [ ] Git committed
- [ ] Notes checklist updated
- [ ] Summary email sent or drafted

By UP-Thawatchai — siseof@gmail.com
