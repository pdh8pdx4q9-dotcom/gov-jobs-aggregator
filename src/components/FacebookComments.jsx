import { useEffect, useMemo, useRef, useState } from 'react'
import { toCanonicalUrl } from '../utils/seo'

const SDK_ID = 'facebook-jssdk'
const SDK_LOCALE = 'th_TH'
const SDK_VERSION = 'v20.0'
const FB_CONNECTED_STORAGE_KEY = 'hgr_fb_connected_v1'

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

function openCenteredFacebookPopup(targetUrl) {
  const width = 600
  const height = 680
  const left = Math.max(0, Math.round((globalThis.screen?.width || 1280) / 2 - width / 2))
  const top = Math.max(0, Math.round((globalThis.screen?.height || 800) / 2 - height / 2))
  const features = `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no,resizable=yes,scrollbars=yes`
  if (typeof globalThis.open === 'function') {
    return globalThis.open(targetUrl, 'hgr_facebook_connect_popup', features)
  }
  return null
}

export default function FacebookComments({ job }) {
  const containerRef = useRef(null)
  const { appId, enabled } = getFacebookConfig()
  const [connectModalOpen, setConnectModalOpen] = useState(false)
  const [fbConnected, setFbConnected] = useState(() => {
    try {
      return localStorage.getItem(FB_CONNECTED_STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [pluginKey, setPluginKey] = useState(0)
  const commentUrl = useMemo(() => toCanonicalUrl(`/job/${job.id}`), [job.id])

  const fbLoginPopupUrl = useMemo(() => {
    const shareReturn = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(commentUrl)}`
    return `https://www.facebook.com/login.php?next=${encodeURIComponent(shareReturn)}`
  }, [commentUrl])

  const reparsePlugin = () => {
    if (globalThis.FB?.XFBML?.parse && containerRef.current) {
      globalThis.FB.XFBML.parse(containerRef.current)
    }
  }

  useEffect(() => {
    if (!enabled) return undefined
    loadFacebookSdk(appId, reparsePlugin)
    return undefined
  }, [appId, enabled, commentUrl, pluginKey])

  const handleConnectFacebookClick = () => {
    setConnectModalOpen(true)

    if (appId && typeof globalThis.FB?.login === 'function') {
      globalThis.FB.login((response) => {
        if (response?.authResponse) {
          try {
            localStorage.setItem(FB_CONNECTED_STORAGE_KEY, '1')
          } catch {
            // ignore storage restriction
          }
          setFbConnected(true)
          setPluginKey((k) => k + 1)
          setConnectModalOpen(false)
        }
      })
      return
    }

    const popup = openCenteredFacebookPopup(fbLoginPopupUrl)
    if (popup && typeof popup.focus === 'function') {
      popup.focus()
    }
  }

  const handleConfirmConnected = () => {
    try {
      localStorage.setItem(FB_CONNECTED_STORAGE_KEY, '1')
    } catch {
      // ignore storage restriction
    }
    setFbConnected(true)
    setPluginKey((k) => k + 1)
    setConnectModalOpen(false)
    setTimeout(reparsePlugin, 80)
  }

  return (
    <section className="card mb-4" aria-labelledby="job-comments-title">
      <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Community</p>
          <h2 id="job-comments-title" className="text-lg font-bold text-gray-900">
            ความคิดเห็นเกี่ยวกับตำแหน่งนี้
          </h2>
          <p className="mt-0.5 text-sm text-gray-600">
            กดปุ่ม &ldquo;เชื่อม Facebook&rdquo; เพื่อล็อกอินบัญชี Facebook ของคุณสำหรับแสดงความคิดเห็นและแชร์ประกาศนี้
          </p>
        </div>

        {enabled ? (
          <button
            type="button"
            onClick={handleConnectFacebookClick}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 shadow-xs ${
              fbConnected
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#1877F2] hover:bg-[#0f62d4] text-white'
            }`}
          >
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white text-[#1877F2] font-extrabold text-xs leading-none">
              f
            </span>
            <span>{fbConnected ? '✓ เชื่อม Facebook แล้ว' : 'เชื่อม Facebook'}</span>
          </button>
        ) : (
          <span className="badge shrink-0 bg-amber-100 text-amber-700">
            ปิดการแสดงความคิดเห็นชั่วคราว
          </span>
        )}
      </div>

      {enabled ? (
        <div ref={containerRef} className="overflow-hidden rounded-xl border border-gray-200 bg-white p-3">
          <div
            key={`fb-plugin-${pluginKey}`}
            className="fb-comments"
            data-href={commentUrl}
            data-width="100%"
            data-numposts="6"
            data-order-by="reverse_time"
          />
          <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>💡 หลังเข้าสู่ระบบ Facebook แล้ว สามารถพิมพ์ความคิดเห็นในกล่องด้านบนได้ทันที</span>
            <button
              type="button"
              onClick={() => openCenteredFacebookPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(commentUrl)}`)}
              className="font-semibold text-[#1877F2] hover:underline cursor-pointer"
            >
              แชร์ตำแหน่งนี้บน Facebook ↗
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
          <p className="font-semibold">ระบบความคิดเห็นถูกปิดใช้งานชั่วคราว</p>
        </div>
      )}

      {connectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เชื่อมต่อบัญชี Facebook"
          className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#1877F2] text-white flex items-center justify-center text-xl font-black">
                  f
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">เชื่อมต่อบัญชี Facebook</h3>
                  <p className="text-xs text-slate-500">เข้าสู่ระบบผ่านหน้าต่าง Popup ของ Facebook</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConnectModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2 cursor-pointer"
                aria-label="ปิดหน้าต่างเชื่อม Facebook"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3.5 text-sm text-slate-700 mb-4 leading-relaxed">
              ระบบได้เปิดหน้าต่าง Popup ของ <strong>Facebook</strong> เพื่อให้คุณเข้าสู่ระบบอย่างปลอดภัยแล้ว เมื่อล็อกอินเสร็จแล้ว กดปุ่ม <strong>&ldquo;ซิงก์บัญชี Facebook เสร็จสิ้น&rdquo;</strong> ด้านล่างเพื่อรีเฟรชกล่องความคิดเห็นทันที
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleConfirmConnected}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#0f62d4] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                ✓ ล็อกอินแล้ว · ซิงก์บัญชี Facebook เสร็จสิ้น
              </button>
              <button
                type="button"
                onClick={() => openCenteredFacebookPopup(fbLoginPopupUrl)}
                className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                ↗ เปิดหน้าต่าง Popup ล็อกอิน Facebook อีกครั้ง
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
