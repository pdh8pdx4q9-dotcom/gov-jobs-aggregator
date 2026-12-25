export function cleanField(value) {
  if (value === null || value === undefined) return ''
  const text = String(value).trim()
  if (!text) return ''
  const lower = text.toLowerCase()
  if (lower === 'null' || lower === 'undefined' || lower === 'n/a' || text === 'ไม่ระบุ') return ''
  return text
}
