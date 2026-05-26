# TODO

## Phase 4 — Job UX Improvements

- [x] อ่าน README.md, TODO.md และ git status ก่อนเริ่มงาน
- [x] เพิ่ม login เข้าไปจัดการ ads
- [x] เปลี่ยนการ์ดงานที่หมดเขตรับสมัครแล้วให้พื้นหลังเป็นสีแดง
- [x] เปลี่ยนข้อความงานหมดเขตเป็น `หมดเขต xxxxxxx รับสมัครแล้ว`
- [x] เพิ่ม test สำหรับสถานะงานหมดเขตและพื้นหลังสีแดง
- [x] รัน `npm test -- --run src/test/JobCard.test.jsx`
- [x] รัน `npm test -- --run`
- [x] รัน `npm run lint`
- [x] รัน `npm run build`
- [ ] Manual responsive browser QA หลัง sandbox เปิด dev server ได้
- [x] Push ไป GitHub หลัง network resolve `github.com` ได้

## Next Ideas

- [ ] กดเข้าไปในหน้า detail ให้ user สามารถ comment แสดงความคิดเห็นได้ผ่าน Facebook login
- [ ] ถ้างานราชการที่เปิดรับสมัครเป็น PDF ให้แสดง PDF ที่รับสมัครด้วย
- [ ] เพิ่มบทความ การเตรียมตัวการสมัครงาน / วิธีสอบสัมภาษณ์ / จิตวิทยาสำหรับ HR เพื่อคัดคนเข้างาน
- [x] ต่อ public ad rendering/tracking จาก `admin_ads`
- [ ] เพิ่ม refresh/expiry handling สำหรับ JWT session
- [ ] ทำ live smoke test กับ PostgreSQL และ admin credentials จริง
