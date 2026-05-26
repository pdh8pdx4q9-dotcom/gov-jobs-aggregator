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
