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

function looksLikePdf(value) {
  if (!isSafeHttpUrl(value)) return false

  const url = new URL(value.trim())
  return url.pathname.toLowerCase().endsWith('.pdf')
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

  return null
}

const FRAME_BLOCKED_PDF_HOSTS = new Set(['job.ocsc.go.th'])

export function getEmbeddablePdfUrl(pdfUrl) {
  if (!isSafeHttpUrl(pdfUrl)) return ''
  try {
    const parsed = new URL(pdfUrl.trim())
    if (FRAME_BLOCKED_PDF_HOSTS.has(parsed.hostname.toLowerCase())) {
      const configuredApi = (import.meta.env?.VITE_API_URL || '').trim()
      const host = globalThis.location?.hostname || 'localhost'
      const isLocal = host === 'localhost' || host === '127.0.0.1'
      if (isLocal) {
        const apiBase = configuredApi || 'http://localhost:4000'
        return `${apiBase.replace(/\/$/, '')}/api/pdf-proxy?url=${encodeURIComponent(parsed.toString())}`
      }
      if (configuredApi && !/^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(configuredApi)) {
        return `${configuredApi.replace(/\/$/, '')}/api/pdf-proxy?url=${encodeURIComponent(parsed.toString())}`
      }
      // Static cloud fallback viewer when upstream .go.th blocks direct iframe embedding
      return `https://docs.google.com/viewer?url=${encodeURIComponent(parsed.toString())}&embedded=true`
    }
    return parsed.toString()
  } catch {
    return pdfUrl.trim()
  }
}
