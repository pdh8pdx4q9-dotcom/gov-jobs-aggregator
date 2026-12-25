import { useEffect, useMemo, useRef } from 'react'
import { toCanonicalUrl } from '../utils/seo'

const SDK_ID = 'facebook-jssdk'
const SDK_LOCALE = 'th_TH'
const SDK_VERSION = 'v20.0'

function getFacebookConfig() {
  return {
    appId: (import.meta.env.VITE_FACEBOOK_APP_ID || '').trim(),
    enabled: import.meta.env.VITE_FACEBOOK_COMMENTS_ENABLED !== 'false',
  }
}

function ensureFacebookRoot() {
  if (!document.getElementById('fb-root')) {
    const root = document.createElement('div')
    root.id = 'fb-root'
    document.body.prepend(root)
  }
}

function loadFacebookSdk(appId, onReady) {
  ensureFacebookRoot()

  const existingScript = document.getElementById(SDK_ID)
  if (existingScript) {
    existingScript.addEventListener('load', onReady, { once: true })
    onReady()
    return
  }

  const script = document.createElement('script')
  script.id = SDK_ID
  script.async = true
  script.defer = true
  script.crossOrigin = 'anonymous'
  script.src = `https://connect.facebook.net/${SDK_LOCALE}/sdk.js#xfbml=1&version=${SDK_VERSION}&appId=${encodeURIComponent(appId)}`
  script.addEventListener('load', onReady, { once: true })
  document.body.appendChild(script)
}

export default function FacebookComments({ job }) {
  const containerRef = useRef(null)
  const { appId, enabled } = getFacebookConfig()
  const commentUrl = useMemo(() => toCanonicalUrl(`/job/${job.id}`), [job.id])
  const isConfigured = enabled && Boolean(appId)

  useEffect(() => {
    if (!isConfigured) return undefined

    const parseComments = () => {
      if (globalThis.FB?.XFBML?.parse && containerRef.current) {
        globalThis.FB.XFBML.parse(containerRef.current)
      }
    }

    loadFacebookSdk(appId, parseComments)
    return undefined
  }, [appId, isConfigured])

  return (
    <section className="card mb-4" aria-labelledby="job-comments-title">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Community</p>
          <h2 id="job-comments-title" className="text-lg font-bold text-gray-900">
            ความคิดเห็นเกี่ยวกับตำแหน่งนี้
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            พูดคุย แชร์ประสบการณ์สอบ และช่วยกันตรวจข้อมูลประกาศจาก Facebook
          </p>
        </div>
        <span className={`badge ${isConfigured ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
          {isConfigured ? 'Facebook พร้อมใช้งาน' : 'รอเชื่อมต่อ Facebook'}
        </span>
      </div>

      {isConfigured ? (
        <div ref={containerRef} className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50 p-3">
          <div
            className="fb-comments"
            data-href={commentUrl}
            data-width="100%"
            data-numposts="6"
            data-order-by="reverse_time"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
          <p className="font-semibold">ระบบความคิดเห็นจะเปิดหลังยืนยัน Facebook App และโดเมน production</p>
          <p className="mt-1 text-amber-700">
            ตอนนี้ผู้สมัครยังอ่านรายละเอียดและสมัครผ่านหน่วยงานต้นทางได้ตามปกติ
          </p>
        </div>
      )}
    </section>
  )
}
