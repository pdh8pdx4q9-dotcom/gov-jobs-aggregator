import { useState } from 'react'
import { CATEGORIES, REGIONS } from '../data/jobs'

const FREQ_OPTIONS = [
  { id: 'daily', label: 'ทุกวัน' },
  { id: 'weekly', label: 'ทุกสัปดาห์' },
  { id: 'instant', label: 'ทันทีที่มีประกาศใหม่' },
]

export default function Notify() {
  const [email, setEmail] = useState('')
  const [selectedCats, setSelectedCats] = useState(['all'])
  const [region, setRegion] = useState('all')
  const [freq, setFreq] = useState('daily')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  function toggleCat(id) {
    if (id === 'all') {
      setSelectedCats(['all'])
      return
    }
    setSelectedCats(prev => {
      const without = prev.filter(c => c !== 'all')
      if (without.includes(id)) {
        const next = without.filter(c => c !== id)
        return next.length === 0 ? ['all'] : next
      }
      return [...without, id]
    })
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      setError('กรุณากรอกอีเมลให้ถูกต้อง')
      return
    }
    setError('')
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center page-in">
        <div className="card p-8">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">ลงทะเบียนสำเร็จ!</h2>
          <p className="text-gray-600 mb-1">เราจะแจ้งเตือนตำแหน่งงานราชการใหม่ไปที่</p>
          <p className="font-semibold text-thai-blue mb-6">{email}</p>
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-sm text-gray-700 text-left mb-6">
            <p className="font-semibold text-gray-900 mb-2">สรุปการตั้งค่า</p>
            <div className="space-y-1">
              <p>📂 หมวด: {selectedCats.includes('all') ? 'ทั้งหมด' : selectedCats.map(id => CATEGORIES.find(c => c.id === id)?.label).join(', ')}</p>
              <p>🗺️ ภูมิภาค: {REGIONS.find(r => r.id === region)?.label}</p>
              <p>⏰ ความถี่: {FREQ_OPTIONS.find(f => f.id === freq)?.label}</p>
            </div>
          </div>
          <button
            onClick={() => { setSubmitted(false); setEmail('') }}
            className="btn-secondary"
          >
            เปลี่ยนการตั้งค่า
          </button>
          <p className="text-xs text-gray-400 mt-6">
            ⚠️ ฟีเจอร์นี้อยู่ในช่วง Beta — ระบบแจ้งเตือนจริงจะเปิดใช้เร็วๆ นี้
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 page-in">
      {/* Hero */}
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">🔔</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">แจ้งเตือนงานราชการใหม่</h1>
        <p className="text-gray-600 text-sm">
          รับอีเมลทันทีเมื่อมีตำแหน่งงานที่คุณสนใจเปิดรับสมัคร ไม่พลาดทุกโอกาส
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* Email */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            📧 อีเมล <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={e => { setEmail(e.target.value); setError('') }}
            placeholder="your@email.com"
            className="input-field text-base"
            required
          />
          {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        </div>

        {/* Category selection */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            📂 หมวดงานที่สนใจ
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCat(cat.id)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  selectedCats.includes(cat.id)
                    ? 'bg-thai-blue text-white border-thai-blue'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-thai-blue hover:text-thai-blue'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Region */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            🗺️ ภูมิภาค
          </label>
          <select
            value={region}
            onChange={e => setRegion(e.target.value)}
            className="input-field w-full sm:w-auto"
          >
            {REGIONS.map(r => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>

        {/* Frequency */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">
            ⏰ ความถี่การแจ้งเตือน
          </label>
          <div className="flex flex-wrap gap-2">
            {FREQ_OPTIONS.map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFreq(f.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  freq === f.id
                    ? 'bg-thai-blue text-white border-thai-blue'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-thai-blue'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <button type="submit" className="btn-primary w-full justify-center text-base py-3">
            🔔 ลงทะเบียนรับการแจ้งเตือน
          </button>
          <p className="text-xs text-gray-400 text-center mt-3">
            ยกเลิกได้ตลอดเวลา · ไม่มีสแปม · ข้อมูลปลอดภัย 100%
          </p>
        </div>
      </form>

      {/* Feature preview */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icon: '⚡', title: 'แจ้งทันที', desc: 'ไม่พลาดทุกประกาศใหม่' },
          { icon: '🎯', title: 'ตรงเป้า', desc: 'กรองตามหมวดและภูมิภาค' },
          { icon: '📱', title: 'รับทางอีเมล', desc: 'สะดวก ไม่ต้องเช็คเอง' },
        ].map(item => (
          <div key={item.title} className="card text-center py-4">
            <div className="text-2xl mb-1">{item.icon}</div>
            <p className="font-semibold text-gray-900 text-sm">{item.title}</p>
            <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
