import { useEffect, useMemo, useRef } from 'react'
import { toCanonicalUrl } from '../utils/seo'

const SDK_ID = 'facebook-jssdk'
const SDK_LOCALE = 'th_TH'
const SDK_VERSION = 'v20.0'

function getFacebookConfig() {
  const appId = (import.meta.env.VITE_FACEBOOK_APP_ID || '').trim()
  const explicitlyDisabled = import.meta.env.VITE_FACEBOOK_COMMENTS_ENABLED === 'false'
  return {
    appId,
    enabled: !explicitlyDisabled,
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
  const appParam = appId ? `&appId=${encodeURIComponent(appId)}` : ''
  script.src = `https://connect.facebook.net/${SDK_LOCALE}/sdk.js#xfbml=1&version=${SDK_VERSION}${appParam}`
  script.addEventListener('load', onReady, { once: true })
  document.body.appendChild(script)
}

export default function FacebookComments({ job }) {
  const containerRef = useRef(null)
  const { appId, enabled } = getFacebookConfig()
  const commentUrl = useMemo(() => toCanonicalUrl(`/job/${job.id}`), [job.id])

  useEffect(() => {
    if (!enabled) return undefined

    const parseComments = () => {
      if (globalThis.FB?.XFBML?.parse && containerRef.current) {
        globalThis.FB.XFBML.parse(containerRef.current)
      }
    }

    loadFacebookSdk(appId, parseComments)
    return undefined
  }, [appId, enabled, commentUrl])

  return (
    <section className="card mb-4" aria-labelledby="job-comments-title">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Community</p>
          <h2 id="job-comments-title" className="text-lg font-bold text-gray-900">
            ความคิดเห็นเกี่ยวกับตำแหน่งนี้
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-gray-600">
            เชื่อมต่อระบบคอมเมนต์ Facebook อัตโนมัติ (หากยังไม่ได้ล็อกอิน Facebook ในเบราว์เซอร์ สามารถกดเข้าสู่ระบบในกล่องด้านล่างเพื่อโพสต์ได้ทันที)
          </p>
        </div>
        <span className={`badge shrink-0 ${enabled ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
          {enabled ? 'Facebook เชื่อมต่ออัตโนมัติ' : 'ปิดการแสดงความคิดเห็นชั่วคราว'}
        </span>
      </div>

      {enabled ? (
        <div ref={containerRef} className="overflow-hidden rounded-xl border border-gray-200 bg-white p-3">
          <div
            className="fb-comments"
            data-href={commentUrl}
            data-width="100%"
            data-numposts="6"
            data-order-by="reverse_time"
          />
          <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>💡 หากเบราว์เซอร์มือถือบล็อกปลั๊กอิน Facebook ให้ปิดตัวบล็อกโฆษณาหรือเปิดผ่านเบราว์เซอร์หลัก</span>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(commentUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-thai-blue hover:underline"
            >
              แชร์ตำแหน่งนี้บน Facebook ↗
            </a>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
          <p className="font-semibold">ระบบความคิดเห็นถูกปิดใช้งานชั่วคราว</p>
        </div>
      )}
    </section>
  )
}
