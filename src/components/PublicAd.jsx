import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActiveAds, trackClick, trackImpression } from '../services/ads'

export default function PublicAd({ placement, className = 'mb-2.5 sm:mb-4' }) {
  const [ad, setAd] = useState(null)
  const [collapsedMobile, setCollapsedMobile] = useState(false)
  const tracked = useRef(false)

  useEffect(() => {
    const ads = getActiveAds(placement)
    if (ads.length === 0) {
      setAd(null)
      return
    }
    const picked = ads[Math.floor(Math.random() * ads.length)]
    setAd(picked)
  }, [placement])

  useEffect(() => {
    if (ad && !tracked.current) {
      tracked.current = true
      trackImpression(ad.id)
    }
  }, [ad])

  const handleClick = () => {
    if (ad) trackClick(ad.id)
  }

  if (collapsedMobile) {
    return null
  }

  if (!ad) {
    return (
      <div
        className={`${className} rounded-lg sm:rounded-xl border border-dashed border-amber-300/70 bg-gradient-to-r from-amber-50/60 via-white to-blue-50/40 flex items-center gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2.5 sm:px-4 text-gray-600 text-[11px] sm:text-xs hover:border-[#f5a623] transition-colors group`}
      >
        <span className="text-sm sm:text-base shrink-0">📢</span>
        <Link to="/contact" className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2 truncate">
          <span className="font-semibold text-slate-800 group-hover:text-thai-blue transition-colors truncate">
            ลงโฆษณาเข้าถึงผู้สอบราชการทั่วประเทศ
          </span>
          <span className="hidden sm:inline text-slate-300">·</span>
          <span className="text-[10px] sm:text-xs text-slate-500 truncate">
            คอร์สติวสอบ / หนังสือเตรียมสอบ · LINE: sinjugu
          </span>
        </Link>
        <span className="bg-amber-100/80 text-amber-800 text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0">
          AD
        </span>
        <button
          type="button"
          aria-label="ย่อโฆษณาบนมือถือ"
          onClick={() => setCollapsedMobile(true)}
          className="sm:hidden text-slate-400 hover:text-slate-600 text-xs px-1 leading-none cursor-pointer"
        >
          ✕
        </button>
      </div>
    )
  }

  const isExternal = ad.targetUrl.startsWith('https://')

  return (
    <div className={`${className} relative`}>
      <a
        href={ad.targetUrl}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        className="rounded-lg sm:rounded-xl border border-[#f5a623]/40 bg-gradient-to-r from-amber-50/70 via-white to-amber-50/40 flex items-center gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2.5 sm:px-4 text-[11px] sm:text-xs hover:bg-yellow-50 hover:border-[#f5a623] hover:shadow-xs transition-all group pr-14 sm:pr-4"
      >
        {ad.imageUrl ? (
          <img
            src={ad.imageUrl}
            alt={ad.advertiser}
            className="w-7 h-7 sm:w-11 sm:h-11 object-cover rounded-md sm:rounded-lg shrink-0"
          />
        ) : (
          <span className="text-sm sm:text-xl shrink-0">📢</span>
        )}
        <div className="flex-1 min-w-0 flex flex-col sm:block">
          <p className="font-semibold text-gray-900 truncate group-hover:text-[#003f87] transition-colors">
            {ad.title}
          </p>
          <p className="text-[10px] sm:text-xs text-gray-500 truncate">{ad.advertiser}</p>
        </div>
        <span className="hidden sm:inline-block ml-auto bg-yellow-100 text-[#c8800e] text-[10px] px-2 py-0.5 rounded font-semibold shrink-0">
          AD
        </span>
      </a>
      <div className="sm:hidden absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        <span className="bg-yellow-100 text-[#c8800e] text-[9px] px-1.5 py-0.5 rounded font-semibold">
          AD
        </span>
        <button
          type="button"
          aria-label="ซ่อนโฆษณา"
          onClick={() => setCollapsedMobile(true)}
          className="text-slate-400 hover:text-slate-600 text-xs px-1 leading-none cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
