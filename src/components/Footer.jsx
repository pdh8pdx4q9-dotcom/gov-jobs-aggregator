import qrCode from '/qrcode.png'

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-100 bg-gray-50 py-10 px-4">
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-thai-blue font-bold text-lg mb-1">UP-Thawatchai</p>
        <p className="text-gray-500 text-sm mb-6">
          ถ้าเห็นว่ามีประโยชน์ เลี้ยงกาแฟผมได้เลยนะ ☕
        </p>
        <div className="flex flex-col items-center gap-2 mb-5">
          <img
            src={qrCode}
            alt="QR Code PromptPay สำหรับบริจาค"
            className="w-28 h-28 rounded-xl border border-gray-200 shadow"
          />
          <p className="text-blue-500 text-xs font-medium">PromptPay / บริจาค</p>
        </div>
        <address className="not-italic text-gray-400 text-xs leading-6">
          นาย ธวัชชัย ธรรมคันที<br />
          siseof@gmail.com
        </address>
        <p className="text-gray-300 text-xs mt-4">
          © {new Date().getFullYear()} งานราชการไทย — ข้อมูลเพื่อการศึกษา กรุณาตรวจสอบกับหน่วยงานต้นสังกัดก่อนสมัคร
        </p>
      </div>
    </footer>
  )
}
