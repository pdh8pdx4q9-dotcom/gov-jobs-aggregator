const AGENCY_LOGO_RULES = [
  {
    id: 'police',
    logoUrl: '/logos/agencies/police-edupol-official.png',
    label: 'สำนักงานตำรวจแห่งชาติ',
    keywords: [
      'สำนักงานตำรวจแห่งชาติ',
      'กองการสอบ',
      'กองบัญชาการศึกษา',
      'ตำรวจภูธร',
      'ตำรวจนครบาล',
      'ตำรวจตระเวนชายแดน',
      'นายสิบตำรวจ',
      'นายร้อยตำรวจ',
      'ข้าราชการตำรวจ',
      'สอบตำรวจ',
      'ตำรวจ',
      'edupol.org',
      'policeadmission',
      'royalthaipolice.go.th',
      'police.go.th',
    ],
  },
  {
    id: 'rta',
    logoUrl: '/logos/rta.svg',
    label: 'กองทัพไทย',
    keywords: ['กองทัพบก', 'กองทัพเรือ', 'กองทัพอากาศ', 'กองบัญชาการกองทัพไทย', 'กระทรวงกลาโหม', 'ทหาร', '.mi.th'],
  },
  {
    id: 'coj',
    logoUrl: '/logos/coj.svg',
    label: 'หน่วยงานยุติธรรม',
    keywords: ['ศาลยุติธรรม', 'ศาลปกครอง', 'ศาลรัฐธรรมนูญ', 'อัยการ', 'ตุลาการ', 'กระทรวงยุติธรรม', 'กรมสอบสวนคดีพิเศษ', 'กรมราชทัณฑ์', 'กรมคุมประพฤติ', 'กรมบังคับคดี', 'coj.go.th', 'dsi.go.th'],
  },
  {
    id: 'moph',
    logoUrl: '/logos/moph.svg',
    label: 'กระทรวงสาธารณสุข',
    keywords: ['กระทรวงสาธารณสุข', 'โรงพยาบาล', 'สำนักการแพทย์', 'สำนักอนามัย', 'กรมควบคุมโรค', 'กรมการแพทย์', 'กรมอนามัย', 'กรมสุขภาพจิต', 'สาธารณสุข', 'สภากาชาดไทย', 'moph.go.th'],
  },
  {
    id: 'edu',
    logoUrl: '/logos/edu.svg',
    label: 'สถาบันการศึกษา',
    keywords: ['กระทรวงศึกษาธิการ', 'สำนักงานเขตพื้นที่การศึกษา', 'สพฐ.', 'สพป.', 'สพม.', 'อาชีวศึกษา', 'มหาวิทยาลัย', 'วิทยาลัย', 'โรงเรียน', 'ครูผู้ช่วย', 'อุดมศึกษา', '.ac.th'],
  },
  {
    id: 'bma',
    logoUrl: '/logos/bma.svg',
    label: 'กรุงเทพมหานคร',
    keywords: ['กรุงเทพมหานคร (กทม.)', 'สำนักงาน ก.ก.', 'ข้าราชการกรุงเทพมหานคร', 'bangkok.go.th'],
  },
  {
    id: 'dla',
    logoUrl: '/logos/dla.svg',
    label: 'องค์กรปกครองส่วนท้องถิ่น',
    keywords: ['กรมส่งเสริมการปกครองท้องถิ่น', 'องค์การบริหารส่วนตำบล', 'องค์การบริหารส่วนจังหวัด', 'อบต.', 'อบจ.', 'เทศบาล', 'เมืองพัทยา', 'ท้องถิ่น', 'dla.go.th'],
  },
  {
    id: 'dopa',
    logoUrl: '/logos/dopa.svg',
    label: 'กรมการปกครอง',
    keywords: ['กรมการปกครอง', 'ปลัดอำเภอ', 'กระทรวงมหาดไทย', 'dopa.go.th', 'moi.go.th'],
  },
  {
    id: 'doe',
    logoUrl: '/logos/doe.svg',
    label: 'กรมการจัดหางาน',
    keywords: ['กรมการจัดหางาน', 'สำนักงานจัดหางาน', 'กระทรวงแรงงาน', 'doe.go.th', 'mol.go.th'],
  },
  {
    id: 'moac',
    logoUrl: '/logos/moac.svg',
    label: 'กระทรวงเกษตรและสหกรณ์',
    keywords: ['กระทรวงเกษตรและสหกรณ์', 'กรมส่งเสริมการเกษตร', 'กรมปศุสัตว์', 'กรมประมง', 'กรมชลประทาน', 'กรมพัฒนาที่ดิน', 'กรมวิชาการเกษตร', 'moac.go.th'],
  },
  {
    id: 'dwr',
    logoUrl: '/logos/dwr.svg',
    label: 'กรมทรัพยากรน้ำ',
    keywords: ['กรมทรัพยากรน้ำ', 'กระทรวงทรัพยากรธรรมชาติ', 'กรมอุทยาน', 'กรมป่าไม้', 'dwr.go.th', 'mnre.go.th'],
  },
  {
    id: 'mea',
    logoUrl: '/logos/mea.svg',
    label: 'การไฟฟ้านครหลวง',
    keywords: ['การไฟฟ้านครหลวง', 'กฟน.', 'mea.or.th', 'พนักงาน mea'],
  },
  {
    id: 'pea',
    logoUrl: '/logos/pea.svg',
    label: 'การไฟฟ้าส่วนภูมิภาค',
    keywords: ['การไฟฟ้าส่วนภูมิภาค', 'กฟภ.', 'pea.co.th'],
  },
  {
    id: 'baac',
    logoUrl: '/logos/baac.svg',
    label: 'ธ.ก.ส.',
    keywords: ['ธนาคารเพื่อการเกษตรและสหกรณ์', 'ธ.ก.ส.', 'baac.or.th'],
  },
  {
    id: 'tpbs',
    logoUrl: '/logos/tpbs.svg',
    label: 'Thai PBS',
    keywords: ['thai pbs', 'thaipbs', 'องค์การกระจายเสียงและแพร่ภาพสาธารณะ'],
  },
  {
    id: 'ocsc',
    logoUrl: '/logos/ocsc.svg',
    label: 'สำนักงาน ก.พ.',
    keywords: ['สำนักงาน ก.พ.', 'ก.พ.', 'job.ocsc.go.th', 'ocsc.go.th', 'job ocsc'],
  },
]

const CATEGORY_FALLBACK_LOGOS = {
  police: '/logos/police.svg',
  hospital: '/logos/moph.svg',
  edu: '/logos/edu.svg',
  local: '/logos/dla.svg',
  judge: '/logos/coj.svg',
  soe: '/logos/gov-default.svg',
  central: '/logos/gov-default.svg',
}

export function withBaseUrl(assetPath) {
  if (!assetPath || typeof assetPath !== 'string') return ''
  const trimmed = assetPath.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
  if (trimmed.startsWith('/')) return `${base}${trimmed}`
  return `${base}/${trimmed}`
}

export function resolveFallbackLogo(job = {}) {
  const specific = [
    job.department,
    job.organization,
    job.ministry,
    job.title,
    job.official_url,
    job.apply_url,
    job.url,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  for (const rule of AGENCY_LOGO_RULES) {
    if (rule.id === 'ocsc') continue
    if (rule.keywords.some((kw) => specific.includes(kw.toLowerCase()))) {
      return withBaseUrl(rule.logoUrl)
    }
  }

  const allText = `${specific} ${job.source || ''}`.toLowerCase()
  for (const rule of AGENCY_LOGO_RULES) {
    if (rule.keywords.some((kw) => allText.includes(kw.toLowerCase()))) {
      return withBaseUrl(rule.logoUrl)
    }
  }

  return withBaseUrl(CATEGORY_FALLBACK_LOGOS[job.category] || '/logos/gov-default.svg')
}

export function getJobLogoUrl(job = {}) {
  const explicit = job.logo_url || job.logoUrl
  if (typeof explicit === 'string' && explicit.trim()) {
    return withBaseUrl(explicit)
  }
  return resolveFallbackLogo(job)
}
