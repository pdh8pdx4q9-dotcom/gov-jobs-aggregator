import { useState } from 'react'
import { getJobLogoUrl, resolveFallbackLogo } from '../utils/agencyLogos'

export default function AgencyLogo({
  job,
  sizeClass = 'w-10 h-10',
  imgClass = 'w-8 h-8',
  roundedClass = 'rounded-xl',
  bgClass = 'bg-white border border-gray-200 shadow-xs',
}) {
  const primarySrc = getJobLogoUrl(job)
  const fallbackSrc = resolveFallbackLogo(job)
  const [failedSrc, setFailedSrc] = useState(null)

  const activeSrc = failedSrc === primarySrc ? fallbackSrc : primarySrc
  const altText = `โลโก้ ${job?.department || job?.source || 'หน่วยงานราชการ'}`

  return (
    <div
      className={`${sizeClass} ${roundedClass} ${bgClass} flex items-center justify-center shrink-0 overflow-hidden`}
    >
      <img
        src={activeSrc}
        alt={altText}
        loading="lazy"
        onError={() => {
          if (failedSrc !== primarySrc) setFailedSrc(primarySrc)
        }}
        className={`${imgClass} object-contain`}
      />
    </div>
  )
}
