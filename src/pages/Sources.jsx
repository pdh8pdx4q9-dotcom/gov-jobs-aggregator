import { SOURCES, CATEGORIES } from '../data/jobs'

export default function Sources() {
  const cats = CATEGORIES.filter(c => c.id !== 'all')

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 page-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-2">🌐 แหล่งสมัครงานราชการ</h1>
        <p className="text-white/60 text-sm">
          รวมลิงค์เว็บไซต์ทางการสำหรับสมัครงานและตรวจสอบประกาศรับสมัคร
        </p>
      </div>

      {cats.map(cat => {
        const catSources = SOURCES.filter(s => s.category === cat.id)
        if (catSources.length === 0) return null
        return (
          <div key={cat.id} className="mb-8">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white/80 mb-3">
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
                  className="card flex items-center gap-4 hover:border-blue-200 hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-2xl shrink-0">
                    {source.logo}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white/90 group-hover:text-thai-blue transition-colors">
                      {source.name}
                    </p>
                    <p className="text-xs text-white/40 mt-0.5">{source.description}</p>
                  </div>
                  <span className="text-gray-300 group-hover:text-thai-blue transition-colors">→</span>
                </a>
              ))}
            </div>
          </div>
        )
      })}

      {/* Tips */}
      <div className="card bg-blue-500/10 border-blue-500/20 mt-8">
        <h3 className="font-semibold text-blue-300 mb-3">💡 เคล็ดลับการสมัครงานราชการ</h3>
        <ul className="space-y-2 text-sm text-blue-400">
          <li>• ตรวจสอบคุณสมบัติให้ครบถ้วนก่อนสมัคร</li>
          <li>• เตรียมเอกสาร: สำเนาบัตรประชาชน, สำเนาทะเบียนบ้าน, วุฒิการศึกษา</li>
          <li>• ระวัง! มิจฉาชีพแอบอ้างชื่อหน่วยงานราชการ ตรวจสอบจาก URL ทางการเสมอ</li>
          <li>• ติดตามข่าวสารจากเว็บ ก.พ. (job.ocsc.go.th) เป็นหลัก</li>
          <li>• บางหน่วยงานมีรอบสมัครเฉพาะ ไม่ใช่ตลอดปี</li>
        </ul>
      </div>
    </div>
  )
}
