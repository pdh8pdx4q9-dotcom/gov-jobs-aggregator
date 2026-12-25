import { SOURCES, CATEGORIES } from '../data/jobs'
import { withBaseUrl } from '../utils/agencyLogos'

export default function Sources() {
  const cats = CATEGORIES.filter(c => c.id !== 'all')

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 page-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">🌐 แหล่งสมัครงานราชการ</h1>
        <p className="text-gray-600 text-sm">
          รวมลิงก์เว็บไซต์ทางการของหน่วยงานภาครัฐโดยตรง สำหรับสมัครงานและตรวจสอบประกาศรับสมัคร
        </p>
      </div>

      {cats.map(cat => {
        const catSources = SOURCES.filter(s => s.category === cat.id)
        if (catSources.length === 0) return null
        return (
          <div key={cat.id} className="mb-8">
            <h2 className="flex items-center gap-2 text-base font-semibold text-gray-800 mb-3">
              <span className="text-xl">{cat.icon}</span>
              {cat.label}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {catSources.map(source => (
                <a
                  key={source.id}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card flex items-center gap-4 hover:border-blue-300 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-2xl shrink-0 overflow-hidden border border-gray-200">
                    {source.logoUrl ? (
                      <img src={withBaseUrl(source.logoUrl)} alt={source.name} className="w-10 h-10 object-contain" />
                    ) : (
                      source.logo
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 group-hover:text-thai-blue transition-colors">
                      {source.name}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{source.description}</p>
                  </div>
                  <span className="text-gray-400 group-hover:text-thai-blue transition-colors">→</span>
                </a>
              ))}
            </div>
          </div>
        )
      })}

      {/* Tips */}
      <div className="card bg-blue-50 border-blue-100 mt-8">
        <h3 className="font-semibold text-thai-blue mb-3">💡 เคล็ดลับการสมัครงานราชการ</h3>
        <ul className="space-y-2 text-sm text-blue-900">
          <li>• ตรวจสอบคุณสมบัติให้ครบถ้วนก่อนสมัคร</li>
          <li>• เตรียมเอกสาร: สำเนาบัตรประชาชน, สำเนาทะเบียนบ้าน, วุฒิการศึกษา</li>
          <li>• ระวัง! มิจฉาชีพแอบอ้างชื่อหน่วยงานราชการ ตรวจสอบจาก URL ทางการเสมอ</li>
          <li>• ติดตามข่าวสารจากเว็บ ก.พ. (job.ocsc.go.th) และเว็บไซต์ต้นสังกัดโดยตรงเท่านั้น</li>
          <li>• บางหน่วยงานมีรอบสมัครเฉพาะ ไม่ใช่ตลอดปี</li>
        </ul>
      </div>
    </div>
  )
}
