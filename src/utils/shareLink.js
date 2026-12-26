export const PRETTY_THAI_DOMAIN = 'www.หางานราชการ.com'
export const PRETTY_THAI_ORIGIN = `https://${PRETTY_THAI_DOMAIN}`

export function toPrettyThaiShareUrl(pathname = '/', search = '') {
  const cleanPath = !pathname || pathname === '/' ? '' : `/${String(pathname).replace(/^#?\/+/, '')}`
  const cleanSearch = search && search !== '?' ? (String(search).startsWith('?') ? search : `?${search}`) : ''
  return `${PRETTY_THAI_ORIGIN}${cleanPath}${cleanSearch}`
}

export async function copyPrettyThaiLink(pathname = '/', search = '') {
  const prettyUrl = toPrettyThaiShareUrl(pathname, search)
  try {
    if (globalThis.navigator?.clipboard?.writeText) {
      await globalThis.navigator.clipboard.writeText(prettyUrl)
      return { ok: true, url: prettyUrl }
    }
  } catch {
    // fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = prettyUrl
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    return { ok: true, url: prettyUrl }
  } catch {
    return { ok: false, url: prettyUrl }
  }
}
