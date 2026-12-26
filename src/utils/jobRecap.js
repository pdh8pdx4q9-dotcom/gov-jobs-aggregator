import { cleanField } from './formatField'

const OCSC_PROVINCE_MAP = {
  1: 'กระบี่', 2: 'กรุงเทพมหานคร', 3: 'กาญจนบุรี', 4: 'กาฬสินธุ์', 5: 'กำแพงเพชร',
  6: 'ขอนแก่น', 7: 'จันทบุรี', 8: 'ฉะเชิงเทรา', 9: 'ชลบุรี', 10: 'ชัยนาท',
  11: 'ชัยภูมิ', 12: 'ชุมพร', 13: 'เชียงราย', 14: 'เชียงใหม่', 15: 'ตรัง',
  16: 'ตราด', 17: 'ตาก', 18: 'นครนายก', 19: 'นครปฐม', 20: 'นครพนม',
  21: 'นครราชสีมา', 22: 'นครศรีธรรมราช', 23: 'นครสวรรค์', 24: 'นนทบุรี', 25: 'นราธิวาส',
  26: 'น่าน', 27: 'บึงกาฬ', 28: 'บุรีรัมย์', 29: 'ปทุมธานี', 30: 'ประจวบคีรีขันธ์',
  31: 'ปราจีนบุรี', 32: 'ปัตตานี', 33: 'พระนครศรีอยุธยา', 34: 'พะเยา', 35: 'พังงา',
  36: 'พัทลุง', 37: 'พิจิตร', 38: 'พิษณุโลก', 39: 'เพชรบุรี', 40: 'เพชรบูรณ์',
  41: 'แพร่', 42: 'ภูเก็ต', 43: 'มหาสารคาม', 44: 'มุกดาหาร', 45: 'แม่ฮ่องสอน',
  46: 'ยโสธร', 47: 'ยะลา', 48: 'ร้อยเอ็ด', 49: 'ระนอง', 50: 'ระยอง',
  51: 'ราชบุรี', 52: 'ลพบุรี', 53: 'ลำปาง', 54: 'ลำพูน', 55: 'เลย',
  56: 'ศรีสะเกษ', 57: 'สกลนคร', 58: 'สงขลา', 59: 'สตูล', 60: 'สมุทรปราการ',
  61: 'สมุทรสงคราม', 62: 'สมุทรสาคร', 63: 'สระแก้ว', 64: 'สระบุรี', 65: 'สิงห์บุรี',
  66: 'สุโขทัย', 67: 'สุพรรณบุรี', 68: 'สุราษฎร์ธานี', 69: 'สุรินทร์', 70: 'หนองคาย',
  71: 'หนองบัวลำภู', 72: 'อ่างทอง', 73: 'อำนาจเจริญ', 74: 'อุดรธานี', 75: 'อุตรดิตถ์',
  76: 'อุทัยธานี', 77: 'อุบลราชธานี',
}

const OCSC_EDUCATION_MAP = {
  1: 'ปวช.',
  2: 'ปวท.',
  3: 'ปวส.',
  4: 'ประกาศนียบัตร',
  5: 'ประกาศนียบัตรบัณฑิต',
  6: 'ประกาศนียบัตรบัณฑิตชั้นสูง',
  7: 'อนุปริญญา',
  8: 'ปริญญาตรี',
  9: 'ปริญญาโท',
  10: 'ปริญญาเอก',
  11: 'วุฒิบัตร / หนังสือรับรอง',
}

const OCSC_TYPE_MAP = {
  1: 'ประเภททั่วไป',
  2: 'ประเภทวิชาการ',
  3: 'ประเภทอำนวยการ',
  4: 'ประเภทบริหาร',
  5: 'กลุ่มงานบริการ',
  6: 'กลุ่มงานเทคนิค',
  7: 'กลุ่มงานบริหารทั่วไป',
  8: 'กลุ่มงานวิชาชีพเฉพาะ',
  9: 'กลุ่มงานเชี่ยวชาญเฉพาะ',
  10: 'กลุ่มงานเชี่ยวชาญพิเศษ',
}

const OCSC_LEVEL_MAP = {
  1: 'ระดับปฏิบัติงาน',
  2: 'ระดับชำนาญงาน',
  3: 'ระดับอาวุโส',
  4: 'ระดับทักษะพิเศษ',
  5: 'ระดับปฏิบัติการ',
  6: 'ระดับชำนาญการ',
  7: 'ระดับชำนาญการพิเศษ',
  8: 'ระดับเชี่ยวชาญ',
  9: 'ระดับทรงคุณวุฒิ',
  10: 'ระดับต้น',
  11: 'ระดับสูง',
}

function formatThaiShortDate(isoDateStr) {
  if (!isoDateStr) return ''
  const parsed = new Date(isoDateStr)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function trimSentence(text = '', maxLen = 280) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim()
  if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'null') return ''
  if (cleaned.length <= maxLen) return cleaned
  return `${cleaned.slice(0, maxLen).trim()}...`
}

function extractAgeRequirement(job, fullText) {
  if (cleanField(job?.age_requirement)) return cleanField(job.age_requirement)

  const rangeMatch = fullText.match(
    /อายุ(?:ไม่ต่ำกว่า)?\s*(\d{2})\s*ปี(?:\s*บริบูรณ์)?\s*(?:และ|ถึง|-|–)\s*(?:ไม่เกิน\s*)?(\d{2})\s*ปี/,
  )
  if (rangeMatch) {
    return `${rangeMatch[1]} – ${rangeMatch[2]} ปีบริบูรณ์`
  }

  const maxMatch = fullText.match(/อายุไม่เกิน\s*(\d{2})\s*ปี/)
  if (maxMatch) {
    return `ไม่ต่ำกว่า 18 ปี และไม่เกิน ${maxMatch[1]} ปีบริบูรณ์`
  }

  const minMatch = fullText.match(/อายุไม่ต่ำกว่า\s*(\d{2})\s*ปี/)
  if (minMatch) {
    return `ไม่ต่ำกว่า ${minMatch[1]} ปีบริบูรณ์`
  }

  const catId = Number(job?.raw_payload?.jobCategoryId)
  const typeText = `${job?.type || ''} ${job?.title || ''}`
  if (catId === 1 || /ข้าราชการพลเรือน/.test(typeText)) {
    return 'ไม่ต่ำกว่า 18 ปีบริบูรณ์ (ไม่จำกัดอายุสูงสุด)'
  }
  if (catId === 2 || /พนักงานราชการ/.test(typeText)) {
    return 'ไม่ต่ำกว่า 18 ปีบริบูรณ์ (ไม่จำกัดอายุสูงสุด)'
  }
  if (job?.category === 'police') {
    return 'ไม่ต่ำกว่า 18 ปีบริบูรณ์ (เพดานอายุตามสายงานในประกาศ)'
  }
  if (job?.category === 'soe') {
    return 'ไม่ต่ำกว่า 18 ปีบริบูรณ์ (ไม่เกินเกณฑ์รัฐวิสาหกิจตามประกาศ)'
  }
  return 'ไม่ต่ำกว่า 18 ปีบริบูรณ์ (ตามระเบียบประกาศรับสมัคร)'
}

function extractGenderRequirement(job, fullText) {
  if (cleanField(job?.gender_requirement)) return cleanField(job.gender_requirement)

  if (/เฉพาะเพศชาย|รับเฉพาะชาย|\(เพศชาย\)|เพศชายเท่านั้น/.test(fullText)) {
    return 'เพศชาย (ตามคุณสมบัติเฉพาะตำแหน่ง)'
  }
  if (/เฉพาะเพศหญิง|รับเฉพาะหญิง|\(เพศหญิง\)|เพศหญิงเท่านั้น/.test(fullText)) {
    return 'เพศหญิง (ตามคุณสมบัติเฉพาะตำแหน่ง)'
  }
  return 'ชาย / หญิง (เปิดรับสมัครทุกเพศ)'
}

function extractApplicationPeriod(job) {
  const raw = job?.raw_payload || {}
  const startPrint = cleanField(raw.applicationStartPrint)
  const endPrint = cleanField(raw.applicationEndPrint)
  if (startPrint && endPrint) {
    return `${startPrint} – ${endPrint}`
  }

  const startIso = job?.apply_start_date || raw.applicationStart
  const endIso = job?.deadline || raw.applicationEnd
  const startLabel = formatThaiShortDate(startIso)
  const endLabel = formatThaiShortDate(endIso)
  if (startLabel && endLabel) {
    return `${startLabel} – ${endLabel}`
  }

  const textRangeMatch = `${job?.title || ''} ${job?.requirements || ''}`.match(
    /(?:เปิดรับสมัคร(?:วันที่)?|วันที่)\s*([0-9๐-๙]{1,2}\s*[^\s-–]+(?:\s*[0-9๐-๙]{2,4})?\s*(?:-|–|ถึง)\s*[0-9๐-๙]{1,2}\s*[^\s)]+\s*[0-9๐-๙]{2,4})/,
  )
  if (textRangeMatch) {
    return textRangeMatch[1].trim()
  }

  if (endLabel) {
    const postedLabel = formatThaiShortDate(job?.posted)
    return postedLabel && postedLabel !== endLabel
      ? `${postedLabel} – ${endLabel}`
      : `เปิดรับถึง ${endLabel}`
  }

  return 'ตรวจสอบกำหนดการในประกาศฉบับเต็ม'
}

function extractEducationLabel(job, fullText) {
  const direct = cleanField(job?.education)
  if (direct) return direct

  const ids = Array.isArray(job?.raw_payload?.educationLevelIds)
    ? job.raw_payload.educationLevelIds
    : []
  const mapped = ids.map((id) => OCSC_EDUCATION_MAP[Number(id)]).filter(Boolean)
  if (mapped.length) return mapped.join(' / ')

  const other = cleanField(job?.raw_payload?.educationLevelOther)
  if (other && other !== '-') return other

  const detected = []
  if (/ม\.3|ม\.6|มัธยมศึกษา/.test(fullText)) detected.push('มัธยมศึกษา')
  if (/ปวช\.|ประกาศนียบัตรวิชาชีพ\s*\(ปวช/.test(fullText)) detected.push('ปวช.')
  if (/ปวท\.|วิชาชีพเทคนิค/.test(fullText)) detected.push('ปวท.')
  if (/ปวส\.|วิชาชีพชั้นสูง/.test(fullText)) detected.push('ปวส.')
  if (/อนุปริญญา/.test(fullText)) detected.push('อนุปริญญา')
  if (/ปริญญาตรี|คุณวุฒิระดับปริญญา/.test(fullText)) detected.push('ปริญญาตรี')
  if (/ปริญญาโท/.test(fullText)) detected.push('ปริญญาโท')
  if (/ปริญญาเอก/.test(fullText)) detected.push('ปริญญาเอก')

  return detected.length ? detected.join(' / ') : 'ตามวุฒิเฉพาะตำแหน่งในประกาศ'
}

function extractLocationLabel(job) {
  const direct = cleanField(job?.location)
  if (direct && direct !== 'ตามประกาศหน่วยงาน') return direct

  const ids = Array.isArray(job?.raw_payload?.provinceIds) ? job.raw_payload.provinceIds : []
  const names = ids.map((id) => OCSC_PROVINCE_MAP[Number(id)]).filter(Boolean)
  if (names.length === 1) return names[0]
  if (names.length > 1 && names.length <= 4) return names.join(', ')
  if (names.length > 4) {
    return `${names.slice(0, 3).join(', ')} และอีก ${names.length - 3} จังหวัดทั่วประเทศ`
  }

  const prov = cleanField(job?.province)
  if (prov) return prov
  if (direct) return direct
  return 'ส่วนกลาง / ตามที่หน่วยงานกำหนด'
}

function buildCareerOutcome(job) {
  const raw = job?.raw_payload || {}
  const dept = cleanField(job?.department) || 'หน่วยงานต้นสังกัด'
  const positionName = cleanField(raw.position) || cleanField(job?.title) || 'ตำแหน่งที่เปิดสอบ'
  const catId = Number(raw.jobCategoryId)
  const jType = OCSC_TYPE_MAP[Number(raw.jobTypeId)] || ''
  const jLevel = OCSC_LEVEL_MAP[Number(raw.jobLevelId)] || ''
  const rankTag = [jType, jLevel].filter(Boolean).join(' · ')
  const dutySummary = trimSentence(raw.civilJobDescription || raw.employeeJobDescription, 190)

  const typeStr = `${job?.type || ''} ${job?.title || ''}`

  let headline
  if (catId === 1 || /ข้าราชการพลเรือน/.test(typeStr)) {
    headline = `บรรจุและแต่งตั้งเป็น "ข้าราชการพลเรือนสามัญ" ตำแหน่ง${positionName}${rankTag ? ` (${rankTag})` : ''} สังกัด${dept} ได้รับสวัสดิการรักษาพยาบาลตนเอง-ครอบครัว และสิทธิบำเหน็จบำนาญ`
  } else if (catId === 2 || /พนักงานราชการ/.test(typeStr)) {
    headline = `ได้รับการจัดจ้างเป็น "พนักงานราชการ" ตำแหน่ง${positionName}${rankTag ? ` (${rankTag})` : ''} สังกัด${dept} ได้รับค่าตอบแทนตามกรอบพนักงานราชการ สิทธิประกันสังคม และต่อสัญญาตามกรอบหน่วยงาน`
  } else if (job?.category === 'soe' || /รัฐวิสาหกิจ|กฟน\.|กฟภ\.|กฟผ\.|ธ\.ก\.ส\.|กปน\.|วิทยุการบิน/.test(`${dept} ${typeStr}`)) {
    headline = `บรรจุเป็น "พนักงาน/บุคลากรรัฐวิสาหกิจ" สังกัด${dept} ได้รับเงินเดือนตามโครงสร้างรัฐวิสาหกิจ สวัสดิการค่ารักษาพยาบาล กองทุนสำรองเลี้ยงชีพ และโบนัสตามผลประกอบการ`
  } else if (job?.category === 'police') {
    headline = `บรรจุเข้ารับราชการตำรวจ/ทหาร หรือบุคลากรสังกัด${dept} ได้รับชั้นยศ/ตำแหน่ง สิทธิสวัสดิการข้าราชการ และความก้าวหน้าตามสายงานความมั่นคง`
  } else if (job?.category === 'local') {
    headline = `บรรจุเป็น "ข้าราชการหรือพนักงานส่วนท้องถิ่น" สังกัด${dept} ได้รับสวัสดิการข้าราชการท้องถิ่น สิทธิรักษาพยาบาล และบำเหน็จบำนาญ`
  } else if (job?.category === 'hospital') {
    headline = `บรรจุ/จัดจ้างเป็นบุคลากรสายการแพทย์และสาธารณสุข สังกัด${dept} ได้รับเงินเดือน ค่าตอบแทนพิเศษวิชาชีพ (ถ้ามี) และสวัสดิการภาครัฐ`
  } else if (job?.category === 'edu') {
    headline = `บรรจุเป็นข้าราชการครู บุคลากรทางการศึกษา หรือพนักงานสถาบันอุดมศึกษา สังกัด${dept} พร้อมสวัสดิการและความก้าวหน้าทางวิชาการ`
  } else if (job?.category === 'judge') {
    headline = `บรรจุเข้ารับราชการในองค์กรศาล/กระบวนการยุติธรรม สังกัด${dept} พร้อมเงินประจำตำแหน่งและสวัสดิการตามระเบียบองค์กรอิสระ/ศาล`
  } else {
    headline = `บรรจุ/จัดจ้างเข้าปฏิบัติงานภาครัฐในตำแหน่ง${positionName} สังกัด${dept} ตามประเภท${cleanField(job?.type) || 'บุคลากรภาครัฐ'}`
  }

  return dutySummary ? `${headline}\n• ลักษณะงานย่อ: ${dutySummary}` : headline
}

function buildAcceptedMajors(job, educationLabel) {
  const raw = job?.raw_payload || {}
  const majorRaw = trimSentence(
    raw.civilJobEducation || raw.employeeJobSpecification || job?.qualification || job?.requirements,
    300,
  )
  const catId = Number(raw.jobCategoryId)
  const typeStr = `${job?.type || ''} ${job?.title || ''}`

  let pakKorNote = ''
  if (catId === 1 || /ข้าราชการพลเรือนสามัญ/.test(typeStr)) {
    pakKorNote = 'ต้องสอบผ่านภาค ก. ของสำนักงาน ก.พ. ในระดับวุฒิที่ใช้สมัครหรือสูงกว่า'
  } else if (catId === 2 || /พนักงานราชการ|ลูกจ้าง/.test(typeStr) || job?.category === 'soe') {
    pakKorNote = 'ไม่ต้องใช้ผลสอบภาค ก. ของ ก.พ. (สมัครสอบคัดเลือกกับหน่วยงานได้โดยตรง)'
  }

  const baseMajor = majorRaw || `วุฒิ${educationLabel} ในสาขาวิชาที่หน่วยงานกำหนดตามเอกสารประกาศรับสมัคร`
  return pakKorNote ? `${baseMajor}\n• เงื่อนไข ก.พ.: ${pakKorNote}` : baseMajor
}

function buildExamSubjects(job) {
  const raw = job?.raw_payload || {}
  const parts = []

  const civilKnow = trimSentence(raw.civilJobKnowledge, 280)
  const empKnow = trimSentence(raw.employeeJobKnowledge1, 240)
  const skill = trimSentence(raw.civilJobSkill || raw.employeeJobSkill1, 160)
  const method1 = trimSentence(raw.employeeJobKnowledge2, 140)
  const method3 = trimSentence(raw.employeeJobCompetency2, 140)

  if (civilKnow) {
    parts.push(`• วิชาความรู้ความสามารถเฉพาะตำแหน่ง (ภาค ข.): ${civilKnow}`)
    parts.push('• การประเมินความเหมาะสมกับตำแหน่ง (ภาค ค.): สอบสัมภาษณ์ / ประวัติและสมรรถนะ')
  } else if (empKnow) {
    parts.push(`• ${method1 || 'การประเมินครั้งที่ 1 (สอบข้อเขียน)'}: ${empKnow}`)
    if (skill) parts.push(`• ทักษะ/สอบปฏิบัติ: ${skill}`)
    parts.push(`• ${method3 || 'การประเมินความเหมาะสมกับตำแหน่ง: สอบสัมภาษณ์'}`)
  } else if (skill) {
    parts.push(`• หลักสูตร/วิธีการคัดเลือก: ${skill} และสอบสัมภาษณ์ประเมินความเหมาะสมกับตำแหน่ง`)
  } else if (job?.category === 'soe') {
    parts.push('• ภาคข้อเขียน: ความถนัดทางเชาวน์ปัญญา (Aptitude), ภาษาอังกฤษ และความรู้เฉพาะตำแหน่งงานรัฐวิสาหกิจ')
    parts.push('• ภาคสัมภาษณ์: ประเมินสมรรถนะ ทัศนคติ และความเหมาะสมกับองค์กร')
  } else if (job?.category === 'police') {
    parts.push('• ภาควิชาการ: ความรู้ความสามารถทั่วไป ภาษาไทย ภาษาอังกฤษ คอมพิวเตอร์ และกฎหมาย/วิชาเฉพาะสายงาน')
    parts.push('• ภาคปฏิบัติ/สัมภาษณ์: ทดสอบสมรรถภาพร่างกาย ตรวจร่างกาย และสอบสัมภาษณ์ตามประกาศ')
  } else if (/พนักงานราชการ/.test(`${job?.type || ''} ${job?.title || ''}`)) {
    parts.push('• ประเมินสมรรถนะครั้งที่ 1: สอบข้อเขียนความรู้เกี่ยวกับระเบียบพนักงานราชการ และวิชาเฉพาะตำแหน่ง')
    parts.push('• ประเมินสมรรถนะครั้งที่ 2: สอบสัมภาษณ์ / สอบปฏิบัติ (เกณฑ์ผ่านไม่ต่ำกว่าร้อยละ 60)')
  } else {
    parts.push('• ภาคความรู้ความสามารถเฉพาะตำแหน่ง (ภาค ข.): วิชาเฉพาะสายงานและระเบียบกฎหมายที่เกี่ยวข้อง')
    parts.push('• ภาคความเหมาะสมกับตำแหน่ง (ภาค ค.): สอบสัมภาษณ์ / ประเมินสมรรถนะตามประกาศ PDF ต้นฉบับ')
  }

  return parts.join('\n')
}

export function buildJobDetailInsights(job) {
  if (!job) return null
  const raw = job.raw_payload || {}
  const fullText = [
    job.title,
    job.requirements,
    job.qualification,
    job.education,
    raw.civilJobEducation,
    raw.employeeJobSpecification,
    raw.civilJobDescription,
    raw.employeeJobDescription,
  ]
    .filter(Boolean)
    .join(' ')

  const educationLabel = extractEducationLabel(job, fullText)
  const locationLabel = extractLocationLabel(job)
  const ageRequirement = extractAgeRequirement(job, fullText)
  const genderRequirement = extractGenderRequirement(job, fullText)
  const applicationPeriod = extractApplicationPeriod(job)

  return {
    educationLabel,
    locationLabel,
    ageRequirement,
    genderRequirement,
    applicationPeriod,
    recap: {
      careerOutcome: buildCareerOutcome(job),
      acceptedMajors: buildAcceptedMajors(job, educationLabel),
      examSubjects: buildExamSubjects(job),
    },
  }
}
