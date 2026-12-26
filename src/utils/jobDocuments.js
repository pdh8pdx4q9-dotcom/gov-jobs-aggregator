const PDF_URL_FIELDS = [
  'pdf_url',
  'document_url',
  'application_pdf_url',
  'announcement_pdf_url',
  'attachment_url',
]

function isSafeHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false

  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function extractGoogleDriveFileId(value) {
  if (!isSafeHttpUrl(value)) return ''
  try {
    const url = new URL(value.trim())
    const host = url.hostname.toLowerCase()
    if (host !== 'drive.google.com' && host !== 'docs.google.com') return ''
    const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)
    if (fileMatch) return fileMatch[1]
    const idParam = url.searchParams.get('id')
    return idParam && /^[a-zA-Z0-9_-]+$/.test(idParam) ? idParam : ''
  } catch {
    return ''
  }
}

export function looksLikePdf(value) {
  if (!isSafeHttpUrl(value)) return false

  if (extractGoogleDriveFileId(value)) return true

  const url = new URL(value.trim())
  const lowerPath = url.pathname.toLowerCase()
  if (lowerPath.endsWith('.pdf')) return true
  if (/\/prd\/download\/download_by_pool_file\/\d+/i.test(lowerPath)) return true
  return false
}

function getFirstDocumentFromList(documents) {
  if (!Array.isArray(documents)) return null

  return documents.find(document => {
    if (typeof document === 'string') return looksLikePdf(document)
    return looksLikePdf(document?.url)
  }) ?? null
}

export function getJobPdfDocument(job) {
  if (!job) return null

  const directUrl = PDF_URL_FIELDS.map(field => job[field]).find(looksLikePdf)
  if (directUrl) {
    return {
      title: job.document_title || job.pdf_title || 'ประกาศรับสมัครฉบับ PDF',
      url: directUrl.trim(),
    }
  }

  const document = getFirstDocumentFromList(job.documents)
    ?? getFirstDocumentFromList(job.pdf_attachments)
    ?? getFirstDocumentFromList(job.pdfAttachments)
  if (typeof document === 'string') {
    return {
      title: 'ประกาศรับสมัครฉบับ PDF',
      url: document.trim(),
    }
  }

  if (document) {
    return {
      title: document.title || 'ประกาศรับสมัครฉบับ PDF',
      url: document.url.trim(),
    }
  }

  if (looksLikePdf(job.raw_payload?.fileName)) {
    return {
      title: 'ประกาศรับสมัครฉบับ PDF',
      url: job.raw_payload.fileName.trim(),
    }
  }

  // Fallback for announcements whose primary link is itself an official PDF or Google Drive PDF (e.g. Edupol Police, DOE, EGAT, DWR)
  const fallbackDocUrl = [job.url, job.apply_url, job.official_url].find(looksLikePdf)
  if (fallbackDocUrl) {
    return {
      title: 'ประกาศรับสมัครฉบับ PDF',
      url: fallbackDocUrl.trim(),
    }
  }

  return null
}

// Official government PDF hosts that send frame-ancestors 'self' / X-Frame-Options: SAMEORIGIN or require streaming proxy
const FRAME_BLOCKED_PDF_HOSTS = new Set([
  'job.ocsc.go.th',
  'dwr.go.th',
  'www.dwr.go.th',
  'doe.go.th',
  'www.doe.go.th',
  'moph.go.th',
  'www.moph.go.th',
  'hr.moph.go.th',
])

export function isFrameBlockedPdfHost(pdfUrl) {
  if (!isSafeHttpUrl(pdfUrl)) return false
  if (extractGoogleDriveFileId(pdfUrl)) return false
  try {
    const parsed = new URL(pdfUrl.trim())
    return FRAME_BLOCKED_PDF_HOSTS.has(parsed.hostname.toLowerCase()) || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function getEmbeddablePdfUrl(pdfUrl, viewerMode = 'auto') {
  if (!isSafeHttpUrl(pdfUrl)) return ''

  const driveFileId = extractGoogleDriveFileId(pdfUrl)
  if (driveFileId) {
    return `https://drive.google.com/file/d/${driveFileId}/preview`
  }

  try {
    const parsed = new URL(pdfUrl.trim())
    if (isFrameBlockedPdfHost(parsed.toString())) {
      const configuredApi = (import.meta.env?.VITE_API_URL || '').trim()
      const host = globalThis.location?.hostname || 'localhost'
      const isLocal = host === 'localhost' || host === '127.0.0.1'
      if (isLocal && viewerMode !== 'gview') {
        const apiBase = configuredApi || 'http://localhost:4000'
        return `${apiBase.replace(/\/$/, '')}/api/pdf-proxy?url=${encodeURIComponent(parsed.toString())}`
      }
      if (configuredApi && !/^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(configuredApi) && viewerMode !== 'gview') {
        return `${configuredApi.replace(/\/$/, '')}/api/pdf-proxy?url=${encodeURIComponent(parsed.toString())}`
      }
      // Static cloud fallback viewer when upstream .go.th blocks direct iframe embedding
      if (viewerMode === 'direct') {
        return parsed.toString()
      }
      return `https://docs.google.com/viewer?url=${encodeURIComponent(parsed.toString())}&embedded=true`
    }
    return parsed.toString()
  } catch {
    return pdfUrl.trim()
  }
}
