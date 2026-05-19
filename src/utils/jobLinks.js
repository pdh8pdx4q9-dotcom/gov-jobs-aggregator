export function sanitizeExternalUrl(value) {
  if (typeof value !== 'string') return ''

  const trimmed = value.trim()
  if (!trimmed) return ''

  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : ''
  } catch {
    return ''
  }
}

function normalizeSourceText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
}

export function getApplyUrl(job, sources = []) {
  const canonicalUrl = sanitizeExternalUrl(job?.apply_url)
  if (canonicalUrl) return canonicalUrl

  const directUrl = sanitizeExternalUrl(job?.url)
  if (directUrl) return directUrl

  const sourceName = normalizeSourceText(job?.source)
  const rawSource = normalizeSourceText(job?.raw_source)
  if (!sourceName && !rawSource) return ''

  const matchedSource = sources.find(source => {
    const candidates = [
      normalizeSourceText(source.name),
      normalizeSourceText(source.id),
      normalizeSourceText(source.url),
    ].filter(Boolean)

    return candidates.some(candidate =>
      (sourceName && (candidate.includes(sourceName) || sourceName.includes(candidate))) ||
      (rawSource && (candidate.includes(rawSource) || rawSource.includes(candidate)))
    )
  })

  return sanitizeExternalUrl(matchedSource?.url)
}
