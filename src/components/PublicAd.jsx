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
        className={`${className} rounded-lg sm:rounded-xl border border-slate-200/80 bg-white/95 flex items-center gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2.5 sm:px-4 text-slate-600 text-[11px] sm:text-xs`}
      >
        <span className="bg-slate-100 text-slate-600 text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0">
          ผู้สนับสนุน
        </span>
        <Link to="/contact" className="flex-1 min-w-0 truncate hover:text-thai-blue transition-colors">
          ประชาสัมพันธ์คอร์สติวสอบและคู่มือเตรียมสอบราชการ · ติดต่อลงโฆษณา LINE: sinjugu
        </Link>
      </div>
    )
  }

  const sameOriginPrefix = 'https://xn--12clj3d7bc4c0cbcc.com'
  const internalPath = ad.targetUrl.startsWith(sameOriginPrefix)
    ? ad.targetUrl.slice(sameOriginPrefix.length) || '/'
    : ''
  const isExternal = ad.targetUrl.startsWith('https://') && !internalPath

  const content = (
    <>
      {ad.imageUrl ? (
        <img
          src={ad.imageUrl}
          alt={ad.advertiser}
          className="w-7 h-7 sm:w-10 sm:h-10 object-cover rounded-md sm:rounded-lg shrink-0"
        />
      ) : (
        <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-blue-50 border border-blue-100 text-thai-blue flex items-center justify-center text-xs sm:text-base shrink-0">
          📘
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-800 truncate group-hover:text-thai-blue transition-colors">
          {ad.title}
        </p>
        <p className="hidden sm:block text-[11px] text-slate-500 truncate mt-0.5">{ad.advertiser}</p>
      </div>
      <span className="hidden sm:inline-block ml-auto bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded font-medium shrink-0">
        ผู้สนับสนุน
      </span>
    </>
  )

  return (
    <div className={`${className} relative`}>
      {internalPath ? (
        <Link
          to={internalPath}
          onClick={handleClick}
          className="rounded-lg sm:rounded-xl border border-slate-200/90 bg-white/95 flex items-center gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2.5 sm:px-3.5 text-[11px] sm:text-xs hover:border-blue-300 hover:shadow-2xs transition-all group pr-16 sm:pr-3.5"
        >
          {content}
        </Link>
      ) : (
        <a
          href={ad.targetUrl}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          onClick={handleClick}
          className="rounded-lg sm:rounded-xl border border-slate-200/90 bg-white/95 flex items-center gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2.5 sm:px-3.5 text-[11px] sm:text-xs hover:border-blue-300 hover:shadow-2xs transition-all group pr-16 sm:pr-3.5"
        >
          {content}
        </a>
      )}

      <div className="sm:hidden absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        <span className="bg-slate-100 text-slate-500 text-[9px] px-1.5 py-0.5 rounded font-medium">
          สปอนเซอร์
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
