# TODO

## Phase 4 — Admin Login

- [x] อ่าน README.md, TODO.md และ git status ก่อนเริ่มงาน
- [x] เพิ่มหน้า `/admin/login` สำหรับเข้าสู่ระบบผู้ดูแล
- [x] ต่อ login เข้ากับ `/api/admin/login` และ JWT token storage เดิม
- [x] เพิ่ม local fallback session สำหรับพัฒนาเมื่อ API/DB ยังไม่พร้อม
- [x] ป้องกัน route `/admin/ads` ด้วย admin session
- [x] เพิ่ม logout / switch account ในหน้า admin ads
- [x] เพิ่ม tests สำหรับ local session และ logout
- [x] รัน `npm test -- --run src/test/AdminAds.test.jsx`
- [x] รัน `npm test -- --run`
- [x] รัน `npm run lint`
- [x] รัน `npm run build`
- [ ] Manual responsive browser QA หลัง sandbox เปิด dev server ได้
- [x] Commit local หลังตรวจรวมกับไฟล์ crawl automation รอบ 2026-05-26
- [ ] Push ไป GitHub หลัง network resolve `github.com` ได้

## Next Ideas

- [ ] ต่อ public ad rendering/tracking จาก `admin_ads`
- [ ] เพิ่ม refresh/expiry handling สำหรับ JWT session
- [ ] ทำ live smoke test กับ PostgreSQL และ admin credentials จริง
