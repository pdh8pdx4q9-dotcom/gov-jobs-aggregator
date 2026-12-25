export function isLocalHostEnvironment() {
  const host = globalThis.location?.hostname || 'localhost'
  return host === 'localhost' || host === '127.0.0.1'
}

export function getLiveApiBase() {
  const configured = (import.meta.env?.VITE_API_URL || '').trim()
  if (configured) {
    // Never call http://localhost from a public production domain
    if (!isLocalHostEnvironment() && /^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(configured)) {
      return ''
    }
    return configured.replace(/\/$/, '')
  }
  if (isLocalHostEnvironment()) {
    return 'http://localhost:4000'
  }
  return ''
}

export function getStaticDataUrl(filename) {
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '')
  return `${base}/data/${filename}`
}
