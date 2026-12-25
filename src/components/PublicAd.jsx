import { useEffect, useRef, useState } from 'react'
import { getActiveAds, trackClick, trackImpression } from '../services/ads'

export default function PublicAd({ placement, className = 'mb-5' }) {
  const [ad, setAd] = useState(null)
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

  if (!ad) {
    return (
      <div className={`${className} rounded-xl border-2 border-dashed border-gray-200 bg-white/80 flex items-center gap-3 py-3 px-4 text-gray-500 text-xs hover:border-[#f5a623] hover:bg-yellow-50/40 transition-colors group cursor-pointer`}>
        <span className="text-lg">📢</span>
        <div>
          <p className="font-semibold text-gray-700 group-hover:text-[#f5a623] transition-colors">พื้นที่โฆษณา</p>
          <p>ติดต่อลงโฆษณา: siseof@gmail.com · LINE: sinjugu</p>
        </div>
        <span className="ml-auto bg-gray-100 group-hover:bg-yellow-100 text-gray-500 group-hover:text-[#f5a623] text-[10px] px-2 py-0.5 rounded font-medium transition-colors shrink-0">AD</span>
      </div>
    )
  }

  const isExternal = ad.targetUrl.startsWith('https://')

  return (
    <a
      href={ad.targetUrl}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      onClick={handleClick}
      className={`${className} rounded-xl border border-[#f5a623]/40 bg-yellow-50/60 flex items-center gap-3 py-3 px-4 text-xs hover:bg-yellow-50 hover:border-[#f5a623] hover:shadow-sm transition-all group`}
    >
      {ad.imageUrl ? (
        <img
          src={ad.imageUrl}
          alt={ad.advertiser}
          className="w-12 h-12 object-cover rounded-lg shrink-0"
        />
      ) : (
        <span className="text-2xl shrink-0">📢</span>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate group-hover:text-[#003f87] transition-colors">{ad.title}</p>
        <p className="text-gray-600 truncate">{ad.advertiser}</p>
      </div>
      <span className="ml-auto bg-yellow-100 text-[#f5a623] text-[10px] px-2 py-0.5 rounded font-medium shrink-0">AD</span>
    </a>
  )
}
