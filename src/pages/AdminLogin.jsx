import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { consumeAdminSessionExpired, loginAdmin } from '../services/ads'

export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState({ username: '', password: '' })
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(() => (
    consumeAdminSessionExpired() ? 'Session หมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่' : ''
  ))
  const redirectTo = location.state?.from?.pathname || '/admin/dashboard'

  async function submitLogin(event) {
    event.preventDefault()
    if (!draft.username.trim() || !draft.password) {
      setError('กรุณากรอกชื่อผู้ใช้และรหัสผ่านผู้ดูแลระบบ')
      return
    }
    setStatus('loading')
    setError('')

    try {
      await loginAdmin(draft)
      navigate(redirectTo, { replace: true })
    } catch {
      setError('ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลระบบไม่ถูกต้อง')
      setStatus('idle')
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 page-in">
      <div className="card space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-thai-blue">Admin Portal · หางานราชการ.com</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">🔒 เข้าสู่ระบบผู้ดูแล</h1>
          <p className="text-sm text-gray-600 mt-2">
            เข้าสู่ระบบเพื่อดูรายงานสถิติผู้เข้าชม วิเคราะห์ข้อมูลเชิงลึก ตำแหน่งงานที่เพิ่ม และจัดการโฆษณา
          </p>
        </div>

        <form onSubmit={submitLogin} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-semibold text-gray-700 mb-1">ชื่อผู้ใช้ (Admin Username)</span>
            <input
              value={draft.username}
              onChange={event => setDraft({ ...draft, username: event.target.value })}
              className="input-field"
              autoComplete="username"
              placeholder="กรอกชื่อผู้ใช้แอดมิน"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-gray-700 mb-1">รหัสผ่าน (Admin Password)</span>
            <input
              type="password"
              value={draft.password}
              onChange={event => setDraft({ ...draft, password: event.target.value })}
              className="input-field"
              autoComplete="current-password"
              placeholder="กรอกรหัสผ่านแอดมิน"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full justify-center" disabled={status === 'loading'}>
            {status === 'loading' ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบผู้ดูแล'}
          </button>
        </form>

        <Link to="/" className="block text-center text-sm text-gray-500 hover:text-thai-blue">
          ← กลับหน้าแรก
        </Link>
      </div>
    </div>
  )
}
