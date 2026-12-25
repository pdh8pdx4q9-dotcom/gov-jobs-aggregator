import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { consumeAdminSessionExpired, loginAdmin, startLocalAdminSession } from '../services/ads'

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
    setStatus('loading')
    setError('')

    try {
      await loginAdmin(draft)
      navigate(redirectTo, { replace: true })
    } catch {
      setError('เข้าสู่ระบบไม่สำเร็จ ตรวจสอบ ADMIN_USERNAME, ADMIN_PASSWORD และ API server')
      setStatus('idle')
    }
  }

  function continueLocalMode() {
    startLocalAdminSession()
    navigate(redirectTo, { replace: true })
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 page-in">
      <div className="card space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-thai-blue">Admin login</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">เข้าสู่ระบบผู้ดูแล</h1>
          <p className="text-sm text-gray-600 mt-2">ใช้บัญชี API สำหรับจัดการโฆษณา หรือเปิด local fallback ระหว่างพัฒนา</p>
        </div>

        <form onSubmit={submitLogin} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-semibold text-gray-700 mb-1">Admin username</span>
            <input
              value={draft.username}
              onChange={event => setDraft({ ...draft, username: event.target.value })}
              className="input-field"
              autoComplete="username"
              placeholder="ADMIN_USERNAME"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-gray-700 mb-1">Admin password</span>
            <input
              type="password"
              value={draft.password}
              onChange={event => setDraft({ ...draft, password: event.target.value })}
              className="input-field"
              autoComplete="current-password"
              placeholder="ADMIN_PASSWORD"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" className="btn-primary w-full justify-center" disabled={status === 'loading'}>
            {status === 'loading' ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ API'}
          </button>
        </form>

        <button type="button" onClick={continueLocalMode} className="btn-secondary w-full justify-center">
          ใช้ local fallback
        </button>

        <Link to="/" className="block text-center text-sm text-gray-500 hover:text-thai-blue">
          กลับหน้าแรก
        </Link>
      </div>
    </div>
  )
}
