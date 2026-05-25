export default function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-100 bg-thai-blue py-10 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-white font-bold text-lg mb-1">งานราชการ<span className="text-thai-gold">ไทย</span></p>
        <p className="text-white/60 text-sm mb-4">ค้นหาตำแหน่งงานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศ</p>
        <div className="h-px bg-white/10 mb-5" />
        <address className="not-italic text-white/50 text-xs leading-6">
          Develop by UP Thawatchai X Claude AI<br />
          บ้านอาเนียร์ บ้านแม่เทินเหนือ ตำบลแม่สิน อำเภอศรีสัชนาลัย จังหวัดสุโขทัย 64130<br />
          Ad contact LINE: sinjugu &nbsp;|&nbsp; <a href="mailto:siseof@gmail.com" className="underline hover:text-white transition-colors">siseof@gmail.com</a>
        </address>
        <p className="text-white/30 text-xs mt-5">
          © {new Date().getFullYear()} งานราชการไทย — ข้อมูลเพื่อการศึกษา กรุณาตรวจสอบกับหน่วยงานต้นสังกัดก่อนสมัคร
        </p>
      </div>
    </footer>
  )
}
