export function cleanField(value) {
  if (value === null || value === undefined) return ''
  const text = String(value).trim()
  if (!text) return ''
  const lower = text.toLowerCase()
  if (lower === 'null' || lower === 'undefined' || lower === 'n/a' || text === 'ไม่ระบุ') return ''
  return text.replace(/\s*\((?:WEB|PORT|FB|IG|TT|DIR)\d+\)\s*/gi, ' ').trim()
}

export function cleanJobHeading(title, department) {
  const cleanTitle = cleanField(title)
    .replace(/\s*ดูรายละเอียด\s*$/i, '')
    .replace(/\s*คลิกที่นี่\s*$/i, '')
    .trim()
  const cleanDept = cleanField(department)
  if (!cleanTitle) return cleanDept
  return cleanTitle
}
