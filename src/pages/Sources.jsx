import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SOURCES, CATEGORIES } from '../data/jobs'
import { withBaseUrl } from '../utils/agencyLogos'
import SEOHead from '../components/SEOHead'
import BrandLogo from '../components/BrandLogo'

export default function Sources() {
  const cats = CATEGORIES.filter(c => c.id !== 'all')
  const [failedLogos, setFailedLogos] = useState({})

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 page-in">
      <SEOHead pathname="/sources" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-thai-blue text-[11px] font-semibold border border-blue-100 mb-2">
            ✓ ตราสัญลักษณ์และลิงก์ทางการของหน่วยงานภาครัฐโดยตรง
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <BrandLogo className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
            <span>แหล่งสมัครงานราชการ & เว็บหน่วยงานต้นสังกัด</span>
          </h1>
          <p className="text-gray-600 text-xs sm:text-sm mt-1">
            รวมลิงก์เว็บไซต์ทางการ (.go.th / .or.th / .mi.th) สำหรับสมัครสอบและตรวจเช็คประกาศผลสอบโดยตรงจากแต่ละหน่วยงาน
          </p>
        </div>
        <Link
          to="/results"
          className="btn-primary text-xs py-2 px-3.5 shrink-0 self-start sm:self-auto"
        >
          📋 ไปหน้าติดตามประกาศผลสอบ →
        </Link>
      </div>

      {cats.map(cat => {
        const catSources = SOURCES.filter(s => s.category === cat.id)
        if (catSources.length === 0) return null
        return (
          <section key={cat.id} className="mb-8">
            <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-3">
              <span className="text-lg">{cat.icon}</span>
              <span>{cat.label}</span>
              <span className="text-xs font-normal text-gray-400">({catSources.length} หน่วยงาน)</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {catSources.map(source => {
                const showImg = Boolean(source.logoUrl) && !failedLogos[source.id]
                return (
                  <div
                    key={source.id}
                    className="card p-4 flex items-start gap-3.5 hover:border-blue-300 hover:shadow-md transition-all group"
                  >
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-2xl shrink-0 overflow-hidden border border-slate-200 shadow-2xs p-1.5"
                    >
                      {showImg ? (
                        <img
                          src={withBaseUrl(source.logoUrl)}
                          alt={`ตราสัญลักษณ์ ${source.name}`}
                          loading="lazy"
                          onError={() => setFailedLogos(prev => ({ ...prev, [source.id]: true }))}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span>{source.logo}</span>
                      )}
                    </a>

                    <div className="flex-1 min-w-0">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-sm sm:text-base text-gray-900 group-hover:text-thai-blue transition-colors block truncate"
                      >
                        {source.name}
                      </a>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{source.description}</p>

                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-thai-blue bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors"
                        >
                          เข้าเว็บรับสมัคร ↗
                        </a>
                        {source.resultUrl && (
                          <a
                            href={source.resultUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition-colors"
                          >
                            📋 เช็คประกาศผลสอบ ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}

      {/* Tips */}
      <div className="card bg-blue-50 border-blue-100 mt-8">
        <h3 className="font-semibold text-thai-blue mb-3">💡 เคล็ดลับการสมัครสอบและติดตามผลสอบราชการ</h3>
        <ul className="space-y-2 text-xs sm:text-sm text-blue-900">
          <li>• ตรวจสอบคุณสมบัติเฉพาะตำแหน่งและวุฒิการศึกษาในไฟล์ประกาศ PDF ต้นฉบับก่อนชำระค่าธรรมเนียมทุกครั้ง</li>
          <li>• เตรียมเอกสารสำคัญ: บัตรประชาชน, ทะเบียนบ้าน, ใบปริญญาบัตร/ระเบียนแสดงผลการเรียน (ฉบับอนุมัติจบก่อนวันปิดรับสมัคร) และผลสอบภาค ก. (กรณีข้าราชการพลเรือนสามัญ)</li>
          <li>• ระวังเพจปลอมแอบอ้างชื่อหน่วยงานราชการ — ตรวจสอบโดเมนทางการ (.go.th, .or.th, .mi.th, .ac.th หรือระบบรับสมัครของหน่วยงาน) เสมอ</li>
          <li>• หลังปิดรับสมัคร สามารถกลับมาเช็ควันสอบและรายชื่อผู้สอบผ่านได้ที่เมนู <Link to="/results" className="font-bold underline">ประกาศผลสอบ</Link></li>
        </ul>
      </div>
    </div>
  )
}
