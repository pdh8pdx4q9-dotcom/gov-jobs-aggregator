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

- [ ] กดเข้าไปในหน้า detail ให้ user สามารถ comment แสดงความคิดเห็นได้ผ่าน Facebook login
- [ ] เพิ่มบทความ การเตรียมตัวการสมัครงาน / วิธีสอบสัมภาษณ์ / จิตวิทยาสำหรับ HR เพื่อคัดคนเข้างาน
- [x] ต่อ public ad rendering/tracking จาก `admin_ads`
- [ ] เพิ่ม refresh/expiry handling สำหรับ JWT session
- [ ] ทำ live smoke test กับ PostgreSQL และ admin credentials จริง
