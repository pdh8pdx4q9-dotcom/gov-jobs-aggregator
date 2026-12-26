import { useCallback, useState } from 'react'
import { SOURCES, getStatus } from '../data/jobs'
import { sanitizeExternalUrl } from './jobLinks'

const EXAM_WATCH_KEY = 'hgr_exam_watchlist_v1'

const RESULT_KEYWORDS = /ประกาศผลสอบ|ผลสอบข้อเขียน|ผลสอบสัมภาษณ์|ผู้สอบแข่งขันได้|ขึ้นบัญชีผู้สอบ|ขึ้นบัญชีรายชื่อ|ผลการคัดเลือก|ผู้ผ่านการสอบคัดเลือก|ผู้ผ่านการประเมิน|ประกาศรายชื่อผู้ผ่านการเลือกสรร|เรียกบรรจุ/i
const SHORTLIST_KEYWORDS = /รายชื่อผู้มีสิทธิ์สอบ|รายชื่อผู้มีสิทธิสอบ|ผู้มีสิทธิเข้ารับการประเมิน|ผู้ผ่านการสอบสัมภาษณ์|กำหนดวัน\s*เวลา\s*สถานที่สอบ|ระเบียบเกี่ยวกับการสอบ/i

export function getExamStage(job) {
  if (!job) return 'open'
  if (job.exam_stage) return job.exam_stage
  const text = `${job.title || ''} ${(job.tags || []).join(' ')} ${job.requirements || ''}`
  if (RESULT_KEYWORDS.test(text)) return 'result_announced'
  if (SHORTLIST_KEYWORDS.test(text)) return 'shortlist_announced'
  if (getStatus(job.deadline) === 'closed') return 'awaiting_result'
  return 'open'
}

export function getExamStageMeta(stage) {
  switch (stage) {
    case 'result_announced':
      return {
        id: 'result_announced',
        label: '🏆 ประกาศผลสอบ / ขึ้นบัญชีแล้ว',
        shortLabel: '🏆 ประกาศผลสอบแล้ว',
        badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      }
    case 'shortlist_announced':
      return {
        id: 'shortlist_announced',
        label: '📋 ประกาศรายชื่อผู้มีสิทธิ์สอบ / วันสอบ',
        shortLabel: '📋 รายชื่อผู้มีสิทธิ์สอบ',
        badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
      }
    case 'awaiting_result':
      return {
        id: 'awaiting_result',
        label: '⏳ ปิดรับสมัครแล้ว · รอประกาศรายชื่อ/ผลสอบ',
        shortLabel: '📋 ติดตามผลสอบ',
        badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
      }
    default:
      return {
        id: 'open',
        label: '🟢 กำลังเปิดรับสมัคร (ติดตามผลสอบหลังปิดรับ)',
        shortLabel: 'กำลังเปิดรับสมัคร',
        badgeClass: 'bg-blue-50 text-thai-blue border border-blue-100',
      }
  }
}

export function getOfficialExamResultUrl(job, sources = SOURCES) {
  if (!job) return 'https://job.ocsc.go.th/'
  const safeDirectResult = sanitizeExternalUrl(job.exam_result_url)
  if (safeDirectResult) {
    return safeDirectResult
  }

  const hay = `${job.department || ''} ${job.ministry || ''} ${job.source || ''} ${job.url || ''} ${job.apply_url || ''}`.toLowerCase()

  // IMPORTANT: Never use expired policeadmission.org (hijacked parked domain); use official policeadmission.thaijobjob.com & admission.edupol.org
  if (/ตำรวจ|edupol|police/.test(hay)) return 'https://policeadmission.thaijobjob.com/'
  if (/ท้องถิ่น|สถ\.|dla/.test(hay)) return 'https://dla.thaijobjob.com/'
  if (/ศาลยุติธรรม|coj/.test(hay)) return 'https://op.coj.go.th/'
  if (/การไฟฟ้าส่วนภูมิภาค|กฟภ\.|pea/.test(hay)) return 'https://pea.thaijobjob.com/'
  if (/การไฟฟ้านครหลวง|กฟน\.|mea/.test(hay)) return 'https://mea.thaijobjob.com/'
  if (/การไฟฟ้าฝ่ายผลิต|กฟผ\.|egat/.test(hay)) return 'https://www.egat.co.th/home/recruitment/'
  if (/การประปานครหลวง|กปน\.|mwa/.test(hay)) return 'https://mwa.thaijobjob.com/'
  if (/ธ\.ก\.ส\.|baac|เกษตรและสหกรณ์การเกษตร/.test(hay)) return 'https://baac.thaijobjob.com/'
  if (/วิทยุการบิน|aerothai/.test(hay)) return 'https://recruitment.aerothai.co.th/web/announcement/job'
  if (/thaipbs|thai pbs|กระจายเสียงและแพร่ภาพสาธารณะ/.test(hay)) return 'https://www.thaipbs.or.th/org/careers/result/'
  if (/กองทัพบก|rta\.mi\.th/.test(hay)) return 'https://www.rta.mi.th/'
  if (/รถไฟ|railway/.test(hay)) return 'https://www.railway.co.th/'
  if (/ออมสิน|gsb/.test(hay)) return 'https://www.gsb.or.th/'
  if (/ท่าอากาศยาน|airportthai/.test(hay)) return 'https://corporate.airportthai.co.th/'
  if (/กรมการจัดหางาน|doe\.go\.th/.test(hay)) return 'https://www.doe.go.th/prd/main'
  if (/กรมการปกครอง|dopa\.go\.th/.test(hay)) return 'https://www.dopa.go.th/'
  if (/สาธารณสุข|moph\.go\.th/.test(hay)) return 'https://hr.moph.go.th/'

  const safeApply = sanitizeExternalUrl(job.apply_url)
  if (safeApply) return safeApply
  const safeUrl = sanitizeExternalUrl(job.url)
  if (safeUrl) return safeUrl

  const matchedSource = sources.find(s => s.category === job.category)
  return sanitizeExternalUrl(matchedSource?.resultUrl) || sanitizeExternalUrl(matchedSource?.url) || 'https://job.ocsc.go.th/'
}

export function loadExamWatchlist() {
  try {
    const raw = localStorage.getItem(EXAM_WATCH_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function useExamWatchlist() {
  const [watchedIds, setWatchedIds] = useState(() => new Set(loadExamWatchlist()))

  const isWatching = useCallback((id) => watchedIds.has(String(id)), [watchedIds])

  const toggleWatch = useCallback((id) => {
    const key = String(id)
    setWatchedIds(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      try {
        localStorage.setItem(EXAM_WATCH_KEY, JSON.stringify([...next]))
      } catch {
        // ignore quota error
      }
      return next
    })
  }, [])

  return { watchedIds, isWatching, toggleWatch }
}
