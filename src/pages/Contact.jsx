import { useState } from 'react'
import SEOHead from '../components/SEOHead'
import { withBaseUrl } from '../utils/agencyLogos'
import { openCookieSettingsModal } from '../services/visitorAnalytics'

const CONTACT_EMAIL = 'siseof@gmail.com'
const CONTACT_LINE = 'sinjugu'

const TOPICS = [
  'แจ้งเบาะแสประกาศรับสมัครงานราชการใหม่',
  'ติดต่อลงโฆษณา / ประชาสัมพันธ์',
  'แจ้งแก้ไขข้อมูลหรือลิงก์ประกาศ',
  'สอบถามการใช้งานทั่วไป',
  'ข้อเสนอแนะอื่นๆ',
]

export default function Contact() {
  const [copied, setCopied] = useState('')
  const [qrZoomOpen, setQrZoomOpen] = useState(false)
  const [topic, setTopic] = useState(TOPICS[0])
  const [senderName, setSenderName] = useState('')
  const [message, setMessage] = useState('')

  function copyText(value, label) {
    navigator.clipboard?.writeText(value)
    setCopied(label)
    setTimeout(() => setCopied(''), 2500)
  }

  function handleMailSubmit(event) {
    event.preventDefault()
    const subject = encodeURIComponent(`[หางานราชการ.com] ${topic}`)
    const body = encodeURIComponent(
      `ผู้ติดต่อ: ${senderName || 'ผู้ใช้งานเว็บไซต์'}\nหัวข้อ: ${topic}\n\nรายละเอียด:\n${message}`,
    )
    globalThis.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
  }

  return (
    <>
      <SEOHead pathname="/contact" />
      <div className="max-w-5xl mx-auto px-4 py-8 page-in">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-thai-blue text-xs font-semibold border border-blue-100 mb-3">
            🛡️ ศูนย์ข้อมูลประกาศงานภาครัฐ · หางานราชการ.com
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
            ช่องทางการติดต่อ & แจ้งข้อมูลประกาศงาน
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            ติดต่อทีมงานเพื่อแจ้งประกาศรับสมัครงานราชการเพิ่มเติม แจ้งแก้ไขข้อมูล หรือติดต่อลงโฆษณาประชาสัมพันธ์
          </p>
          <div className="mt-3">
            <button
              type="button"
              onClick={openCookieSettingsModal}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-thai-blue bg-slate-100 hover:bg-blue-50 px-3 py-1.5 rounded-full border border-slate-200 transition-colors cursor-pointer"
            >
              🍪 ตั้งค่าคุกกี้และความเป็นส่วนตัว (PDPA)
            </button>
          </div>
        </div>

        {/* Primary Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          {/* Email Card */}
          <div className="card border border-blue-100 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-thai-blue flex items-center justify-center text-2xl border border-blue-100">
                  📧
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-thai-blue">Official Email</p>
                  <h2 className="text-lg font-bold text-gray-900">ติดต่อทางอีเมล</h2>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                สำหรับหน่วยงานราชการที่ต้องการส่งข่าวประกาศรับสมัครงาน แจ้งแก้ไขข้อมูล หรือติดต่อลงโฆษณาแบนเนอร์บนเว็บไซต์
              </p>
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 font-mono text-base font-semibold text-gray-900 flex items-center justify-between gap-2">
                <span>{CONTACT_EMAIL}</span>
                <button
                  type="button"
                  onClick={() => copyText(CONTACT_EMAIL, 'email')}
                  className="text-xs font-sans font-semibold text-thai-blue hover:underline"
                >
                  {copied === 'email' ? '✓ คัดลอกแล้ว' : 'คัดลอก'}
                </button>
              </div>
            </div>
            <div className="mt-5">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="btn-primary w-full justify-center py-2.5"
              >
                ✉️ ส่งอีเมลถึงทีมงานทันที
              </a>
            </div>
          </div>

          {/* LINE Official Card */}
          <div className="card border border-emerald-100 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-2xl border border-emerald-100">
                  💬
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">LINE Contact</p>
                  <h2 className="text-lg font-bold text-gray-900">ติดต่อด่วนทาง LINE</h2>
                </div>
              </div>
              <div className="flex flex-col items-center text-center gap-4">
                <button
                  type="button"
                  onClick={() => setQrZoomOpen(true)}
                  title="คลิกเพื่อขยาย QR Code ขนาดใหญ่"
                  className="group relative rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 p-3 bg-white shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                  <img
                    src={withBaseUrl('/line-qrcode.jpg')}
                    alt="LINE QR Code ติดต่อทีมงาน"
                    className="w-56 h-56 sm:w-64 sm:h-64 object-contain rounded-lg"
                  />
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 group-hover:underline">
                    🔍 คลิกที่รูปเพื่อขยาย QR Code เต็มจอ
                  </span>
                </button>
                <div className="w-full">
                  <p className="text-sm text-gray-600 mb-3">
                    สแกน QR Code ด้านบนด้วยแอป LINE หรือแอดผ่าน LINE ID เพื่อพูดคุยสอบถามและติดต่อลงโฆษณาโดยตรง
                  </p>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-sm font-semibold text-gray-900 flex items-center justify-between">
                    <span>LINE ID: <span className="font-mono text-emerald-700">{CONTACT_LINE}</span></span>
                    <button
                      type="button"
                      onClick={() => copyText(CONTACT_LINE, 'line')}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      {copied === 'line' ? '✓ คัดลอกแล้ว' : 'คัดลอก ID'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-4 text-center">
              เวลาทำการตอบกลับ: ทุกวัน 08:30 – 20:00 น.
            </p>
          </div>
        </div>

        {qrZoomOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="ขยาย LINE QR Code"
            onClick={() => setQrZoomOpen(false)}
            className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 max-w-md w-full text-center shadow-2xl"
            >
              <div className="flex items-center justify-between mb-3">
                <p className="font-bold text-gray-900">💬 สแกนเพิ่มเพื่อนทาง LINE</p>
                <button
                  type="button"
                  onClick={() => setQrZoomOpen(false)}
                  className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700"
                >
                  ✕ ปิด
                </button>
              </div>
              <img
                src={withBaseUrl('/line-qrcode.jpg')}
                alt="LINE QR Code ขนาดใหญ่"
                className="w-80 h-80 sm:w-96 sm:h-96 mx-auto object-contain rounded-xl border border-gray-100 p-2"
              />
              <p className="mt-3 text-sm font-semibold text-gray-800">
                LINE ID: <span className="font-mono text-emerald-700">{CONTACT_LINE}</span>
              </p>
            </div>
          </div>
        )}

        {/* Trust Standards + Quick Form */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-6 items-start">
          <div className="card bg-blue-50/70 border-blue-100 space-y-4">
            <h2 className="text-base font-bold text-thai-blue flex items-center gap-2">
              <span>🏛️</span> มาตรฐานความน่าเชื่อถือของข้อมูล
            </h2>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span><strong>แหล่งข้อมูลราชการแท้ 100%:</strong> ดึงข้อมูลโดยตรงจากเว็บไซต์หน่วยงานราชการ (`.go.th`, `.or.th`, `.mi.th`, `.ac.th`) ไม่คัดลอกจากเว็บตัวกลาง</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span><strong>อัปเดตทุกเช้า 07:00 น.:</strong> ระบบอัตโนมัติตรวจสอบประกาศเปิดสอบใหม่ เก็บข้อมูลให้ติดตามผลสอบนาน 1 ปีเต็ม และย้ายประกาศที่หมดเขตเกิน 1 ปีเข้าคลังงานเก่าเพื่อไม่ให้สับสน</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span><strong>ปลอดภัยจากมิจฉาชีพ:</strong> เว็บไซต์นี้ไม่มีการเรียกเก็บค่าสมัครสอบหรือขอข้อมูลส่วนบุคคล การสมัครจริงจะเชื่อมต่อไปยังเว็บไซต์ต้นสังกัดเท่านั้น</span>
              </li>
            </ul>
          </div>

          <form onSubmit={handleMailSubmit} className="card space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">ส่งข้อความถึงทีมงาน</h2>
              <p className="text-xs text-gray-500 mt-0.5">กรอกรายละเอียดด้านล่างเพื่อเปิดโปรแกรมส่งอีเมลถึงทีมงานโดยตรง</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">หัวข้อที่ติดต่อ</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="input-field"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">ชื่อผู้ติดต่อ / หน่วยงาน</label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="ระบุชื่อหรือหน่วยงานของคุณ"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">รายละเอียดข้อความ</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="ระบุลิงก์ประกาศราชการ หรือรายละเอียดที่ต้องการติดต่อ..."
                className="input-field"
              />
            </div>

            <button type="submit" className="btn-primary w-full justify-center py-2.5">
              ส่งข้อความผ่านอีเมล →
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
