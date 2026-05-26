# TODO

## Phase 4 — Job UX Improvements

- [x] อ่าน README.md, TODO.md และ git status ก่อนเริ่มงาน
- [x] เพิ่ม login เข้าไปจัดการ ads
- [x] เปลี่ยนการ์ดงานที่หมดเขตรับสมัครแล้วให้พื้นหลังเป็นสีแดง
- [x] เปลี่ยนข้อความงานหมดเขตเป็น `หมดเขต xxxxxxx รับสมัครแล้ว`
- [x] เพิ่ม test สำหรับสถานะงานหมดเขตและพื้นหลังสีแดง
- [x] ถ้างานราชการที่เปิดรับสมัครเป็น PDF ให้แสดง PDF ที่รับสมัครด้วย
- [x] เพิ่ม test สำหรับ PDF document helper และหน้า detail ที่มี PDF
- [x] รัน `npm test -- --run src/test/jobDocuments.test.js src/test/JobDetail.test.jsx`
- [x] รัน `npm test -- --run`
- [x] รัน `npm run lint`
- [x] รัน `npm run build`
- [ ] Manual responsive browser QA หลัง sandbox เปิด dev server ได้ (`listen EPERM 127.0.0.1:5173`)
- [ ] Push ไป GitHub หลัง network resolve `github.com` ได้ (`Could not resolve host: github.com`)

## Next Ideas

- [ ] กดเข้าไปในหน้า detail ให้ user สามารถ comment แสดงความคิดเห็นได้ผ่าน Facebook login (ต้องมี FB App ID จริงจากผู้ใช้)
- [x] เพิ่มบทความ การเตรียมตัวการสมัครงาน / วิธีสอบสัมภาษณ์ / จิตวิทยาสำหรับ HR เพื่อคัดคนเข้างาน
- [x] ต่อ public ad rendering/tracking จาก `admin_ads`
- [x] เพิ่ม expiry handling สำหรับ JWT session และล้าง session หมดอายุอัตโนมัติ
- [x] ต่อ dynamic sitemap/detail route export จาก canonical data source
- [x] เพิ่ม refresh-token flow เมื่อ backend มี refresh endpoint
- [ ] ทำ live smoke test กับ PostgreSQL และ admin credentials จริง

## Session Summary — 2026-05-27 02:04 +07

- [x] อ่าน README.md, TODO.md, automation memory และ git status ก่อนเริ่มงาน
- [x] เลือกงาน `gov-jobs-aggregator` เพราะ refresh-token flow เป็น TODO ที่ยัง code ได้โดยไม่ต้องใช้ credential ภายนอก
- [x] เพิ่ม refresh session ฝั่ง backend: random token, hash storage, one-time rotation, expiry check และ logout revocation
- [x] เพิ่ม `/api/admin/refresh` และ `/api/admin/logout`; login response ส่งทั้ง access token และ refresh token
- [x] อัปเดต frontend admin auth ให้ refresh access token ก่อนโหลด admin ads และ retry หนึ่งครั้งเมื่อ API ตอบ `401`
- [x] อัปเดต logout ให้ revoke refresh token ก่อนล้าง local session
- [x] เพิ่ม tests สำหรับ refresh token rotation/reuse rejection, expired refresh token, expired access token refresh และ 401 retry
- [x] Verified `npm test -- --run src/test/ads.test.js src/test/adminAdsServer.test.js`
- [x] Verified `npm test -- --run`
- [x] Verified `npm run lint`
- [x] Verified `npm run build`
- [x] Commit local changes: `57ef45b feat: add admin refresh tokens`
- [ ] Push ไป GitHub หลัง network resolve `github.com` ได้

## Session Summary — 2026-05-26 23:03 +07

- [x] อ่าน README.md, TODO.md, automation memory และ git status ก่อนเริ่มงาน
- [x] เลือกงาน `gov-jobs-aggregator` เพราะ README ยังมี dynamic sitemap/detail route export ค้างและทำได้โดยไม่ต้องใช้ credential ภายนอก
- [x] เพิ่ม `src/utils/sitemap.js` สำหรับสร้าง sitemap entries จาก static routes, `JOBS`, และ `articles`
- [x] เพิ่ม `scripts/generate-sitemap.js` และ `npm run sitemap`
- [x] Generate `public/sitemap.xml` ใหม่ รวม 58 URLs: static 5, job detail 50, article detail 3
- [x] เพิ่ม tests สำหรับ sitemap coverage และ canonical hash URL บน GitHub Pages
- [x] Verified `npm run sitemap`
- [x] Verified `npm test -- --run src/test/sitemap.test.js`
- [x] Verified `npm test -- --run`
- [x] Verified `npm run lint`
- [x] Verified `npm run build`
- [x] Commit local changes: `047e4a2 feat: generate dynamic sitemap`
- [ ] Push ไป GitHub หลัง network resolve `github.com` ได้ (`Could not resolve host: github.com`)

## Session Summary — 2026-05-26 15:03 +07

- [x] อ่าน README.md, TODO.md และ git status ก่อนเริ่มงาน
- [x] เลือกงาน `gov-jobs-aggregator` เพราะ repo ยังมี commit ที่ push ไม่ได้จาก sandbox และ TODO มีงาน admin session ค้าง
- [x] เพิ่ม expiry-aware admin session handling: JWT ที่หมดอายุจะถูกล้างจาก localStorage และ protected route จะกลับไปหน้า login
- [x] เพิ่ม notice `Session หมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่` ในหน้า admin login หลัง session หมดอายุ
- [x] เพิ่ม cleanup เมื่อ API ตอบ 401 เพื่อไม่ให้ session เก่าค้างใน browser
- [x] เพิ่ม tests สำหรับ JWT ยังไม่หมดอายุ, JWT หมดอายุ, local fallback session และ login notice
- [x] Verified `npm test -- --run src/test/ads.test.js src/test/AdminAds.test.jsx`
- [x] Verified `npm test -- --run`
- [x] Verified `npm run lint`
- [x] Verified `npm run build`
