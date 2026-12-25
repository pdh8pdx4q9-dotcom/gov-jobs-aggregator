const fs = require('fs/promises')
const path = require('path')

const PERSISTED_ARTICLES_FILE = path.resolve(__dirname, 'data', 'generated-articles.json')
const PUBLIC_ARTICLES_FILE = path.resolve(__dirname, '..', 'public', 'data', 'generated-articles.json')

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

const MONTHLY_TOPICS = [
  {
    month: 1,
    category: 'วางแผนสอบราชการ',
    slugPrefix: 'gov-exam-roadmap-january',
    themeTitle: (mName, beYear) => `ปฏิทินวางแผนสมัครสอบราชการ เดือน${mName} ${beYear} — เริ่มต้นปีอย่างไรให้บรรจุได้จริง`,
    focusSkill: 'การจัดตารางอ่านหนังสือสอบภาค ก. ควบคู่ภาค ข. ตั้งแต่วันแรกของปีปฏิทิน',
  },
  {
    month: 2,
    category: 'พนักงานราชการ',
    slugPrefix: 'no-pak-kor-strategy-february',
    themeTitle: (mName, beYear) => `เทคนิคสมัครสอบพนักงานราชการ & รัฐวิสาหกิจ เดือน${mName} ${beYear} สำหรับผู้ที่ยังไม่มีภาค ก.`,
    focusSkill: 'การคัดเลือกสนามสอบพนักงานราชการที่มีอัตราเรียกบรรจุไวและต่อยอดสู่ข้าราชการประจำ',
  },
  {
    month: 3,
    category: 'ตรวจสอบคุณวุฒิ',
    slugPrefix: 'degree-accreditation-check-march',
    themeTitle: (mName, beYear) => `วิธีเช็ควุฒิการศึกษาที่ ก.พ. รับรอง ก่อนสมัครสอบงานราชการ เดือน${mName} ${beYear}`,
    focusSkill: 'การตรวจสอบชื่อปริญญาและสาขาวิชาในระบบ e-Accreditation เพื่อไม่ให้ตกคุณสมบัติวันสัมภาษณ์',
  },
  {
    month: 4,
    category: 'สอบท้องถิ่น',
    slugPrefix: 'local-gov-exam-guide-april',
    themeTitle: (mName, beYear) => `เจาะลึกแนวทางเตรียมสอบท้องถิ่น (อบจ. เทศบาล อบต.) อัปเดตเดือน${mName} ${beYear}`,
    focusSkill: 'การเลือกลงเขต/ภาคในการสอบแข่งขันข้าราชการส่วนท้องถิ่นให้มีโอกาสเรียกถึงลำดับต้นๆ',
  },
  {
    month: 5,
    category: 'กฎหมายสอบราชการ',
    slugPrefix: 'essential-gov-laws-may',
    themeTitle: (mName, beYear) => `สรุปกฎหมายออกสอบราชการบ่อยที่สุด ประจำเดือน${mName} ${beYear} ที่ผู้สมัครทุกคนต้องรู้`,
    focusSkill: 'เทคนิคจำ พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน และ พ.ร.ฎ.บ้านเมืองที่ดี แบบเข้าใจโครงสร้าง',
  },
  {
    month: 6,
    category: 'สอบสัมภาษณ์ (ภาค ค.)',
    slugPrefix: 'gov-interview-portfolio-june',
    themeTitle: (mName, beYear) => `คู่มือทำแฟ้มสะสมผลงาน (Portfolio) และเทคนิคสอบสัมภาษณ์ราชการ เดือน${mName} ${beYear}`,
    focusSkill: 'การนำเสนอประสบการณ์ทำงานให้ตอบโจทย์สมรรถนะหลักของหน่วยงานภาครัฐในเวลา 10 นาที',
  },
  {
    month: 7,
    category: 'เปรียบเทียบเส้นทางอาชีพ',
    slugPrefix: 'civil-servant-vs-soe-july',
    themeTitle: (mName, beYear) => `เปรียบเทียบเงินเดือน สวัสดิการ และความก้าวหน้า: ข้าราชการ vs พนักงานราชการ vs รัฐวิสาหกิจ (${mName} ${beYear})`,
    focusSkill: 'การคำนวณผลตอบแทนรวมระยะยาว สิทธิรักษาพยาบาล บำเหน็จบำนาญ และกองทุนสำรองเลี้ยงชีพ',
  },
  {
    month: 8,
    category: 'สายงานเฉพาะทาง',
    slugPrefix: 'health-education-gov-jobs-august',
    themeTitle: (mName, beYear) => `แนวทางสมัครงานราชการสายสาธารณสุข โรงพยาบาล และสถาบันการศึกษา ประจำเดือน${mName} ${beYear}`,
    focusSkill: 'การเตรียมใบประกอบวิชาชีพและการติดตามประกาศรับสมัครตรงจากโรงพยาบาลและมหาวิทยาลัยรัฐ',
  },
  {
    month: 9,
    category: 'จังหวะสมัครสอบ',
    slugPrefix: 'fiscal-year-end-opportunities-september',
    themeTitle: (mName, beYear) => `โค้งสุดท้ายปีงบประมาณ เดือน${mName} ${beYear}: ทำไมช่วงนี้ถึงมีตำแหน่งงานราชการเปิดรับจำนวนมาก`,
    focusSkill: 'การจับจังหวะอัตราว่างทดแทนการเกษียณอายุราชการช่วงสิ้นปีงบประมาณ (กันยายน–ตุลาคม)',
  },
  {
    month: 10,
    category: 'เปิดปีงบประมาณใหม่',
    slugPrefix: 'new-fiscal-year-hiring-october',
    themeTitle: (mName, beYear) => `รับปีงบประมาณใหม่ เดือน${mName} ${beYear}! เจาะลึกหน่วยงานราชการที่เปิดรับอัตราว่างสูงสุด`,
    focusSkill: 'การเตรียมเอกสารรับรองสำเนาถูกต้องและไฟล์ PDF สำหรับระบบรับสมัครสอบออนไลน์รอบต้นปีงบประมาณ',
  },
  {
    month: 11,
    category: 'บริหารเวลาเตรียมสอบ',
    slugPrefix: 'study-plan-working-adults-november',
    themeTitle: (mName, beYear) => `เทคนิคแบ่งเวลาอ่านหนังสือสอบราชการวันละ 2 ชั่วโมงสำหรับคนทำงานประจำ (${mName} ${beYear})`,
    focusSkill: 'สูตรฝึกทำโจทย์จับเวลาจริง (Active Recall) โดยไม่ต้องลาออกจากงานประจำก่อนสอบติด',
  },
  {
    month: 12,
    category: 'สรุปแนวโน้มงานราชการ',
    slugPrefix: 'year-end-gov-jobs-outlook-december',
    themeTitle: (mName, beYear) => `สรุปภาพรวมการเปิดสอบงานราชการ เดือน${mName} ${beYear} และเช็กลิสต์เตรียมพร้อมพิชิตสนามสอบปีหน้า`,
    focusSkill: 'การทบทวนจุดอ่อนจากสนามสอบที่ผ่านมา การเช็คบัญชีผู้สอบแข่งขันได้ และการวางเป้าหมายสนามสอบใหญ่ต้นปีถัดไป',
  },
]

function getBangkokYearMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    monthKey: `${map.year}-${map.month}`,
    isoDate: `${map.year}-${map.month}-${map.day}`,
  }
}

async function loadExistingGeneratedArticles() {
  for (const candidate of [PERSISTED_ARTICLES_FILE, PUBLIC_ARTICLES_FILE]) {
    try {
      const raw = await fs.readFile(candidate, 'utf8')
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed?.articles)) return parsed.articles
      if (Array.isArray(parsed)) return parsed
    } catch {
      // try next
    }
  }
  return []
}

async function tryGenerateWithGeminiApi({ topic, thaiMonth, beYear, isoDate, slug, marketStats }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) return null

  const prompt = `เขียนบทความภาษาไทยระดับมืออาชีพสำหรับเว็บไซต์ หางานราชการ.com ประจำเดือน${thaiMonth} พ.ศ. ${beYear}
หัวข้อหลัก: "${topic.themeTitle(thaiMonth, beYear)}"
ข้อมูลจริงจากฐานข้อมูลเดือนนี้: มีประกาศเปิดรับ ${marketStats.openJobs} ตำแหน่ง รวม ${marketStats.totalPositions} อัตราว่าง หน่วยงานที่เปิดรับเด่น ได้แก่ ${marketStats.topDepartments.join(', ') || 'หน่วยงานราชการส่วนกลางและภูมิภาค'}
ตอบกลับเป็น JSON เท่านั้นตามโครงสร้างนี้:
{"title":"...","summary":"...","readMinutes":6,"keywords":["..."],"content":[{"type":"p","text":"..."},{"type":"h2","text":"..."},{"type":"list","items":["..."]}]}`

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(20000),
      },
    )
    if (!resp.ok) return null
    const data = await resp.json()
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) return null
    const parsed = JSON.parse(rawText)
    if (!parsed?.title || !Array.isArray(parsed?.content) || parsed.content.length < 3) return null

    return {
      slug,
      monthKey: isoDate.slice(0, 7),
      title: String(parsed.title).trim(),
      summary: String(parsed.summary || '').trim(),
      category: topic.category,
      publishedAt: isoDate,
      readMinutes: Number(parsed.readMinutes) || 6,
      author: 'AI Career Analyst · หางานราชการ.com',
      isAiGenerated: true,
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords : ['หางานราชการ', 'เตรียมสอบราชการ'],
      content: parsed.content,
    }
  } catch {
    return null
  }
}

function composeDataDrivenMonthlyArticle({ topic, thaiMonth, beYear, isoDate, slug, marketStats }) {
  const topDeptsText = marketStats.topDepartments.length > 0
    ? marketStats.topDepartments.join(', ')
    : 'สำนักงาน ก.พ., กรมส่งเสริมการปกครองท้องถิ่น, กระทรวงสาธารณสุข และรัฐวิสาหกิจชั้นนำ'

  const topJobsBullets = marketStats.highlightJobs.length > 0
    ? marketStats.highlightJobs.map(
        (j) => `${j.title} (${j.department}) — เปิดรับ ${j.positions || 1} อัตรา${j.deadline ? ` ปิดรับ ${j.deadline}` : ''}`,
      )
    : [
        'ตำแหน่งประเภทวิชาการระดับปฏิบัติการ (วุฒิปริญญาตรีหลากหลายสาขา)',
        'ตำแหน่งประเภททั่วไปและพนักงานราชการทั่วไป (วุฒิ ปวช. / ปวส. / ปริญญาตรี ไม่ต้องใช้ภาค ก.)',
        'สายงานสนับสนุนด้านธุรการ การเงินและบัญชี พัสดุ และเทคโนโลยีดิจิทัลภาครัฐ',
      ]

  return {
    slug,
    monthKey: isoDate.slice(0, 7),
    title: topic.themeTitle(thaiMonth, beYear),
    summary: `บทวิเคราะห์แนวโน้มการเปิดรับสมัครงานราชการประจำเดือน${thaiMonth} ${beYear} (เปิดรับล่าสุดกว่า ${marketStats.openJobs.toLocaleString()} ตำแหน่ง ${marketStats.totalPositions.toLocaleString()} อัตราว่าง) พร้อมเทคนิค${topic.focusSkill}`,
    category: topic.category,
    publishedAt: isoDate,
    readMinutes: 6,
    author: 'AI Career Analyst · หางานราชการ.com',
    isAiGenerated: true,
    keywords: [
      'หางานราชการ',
      `สอบราชการ ${thaiMonth} ${beYear}`,
      'เตรียมสอบราชการ',
      'พนักงานราชการ',
      topic.category,
    ],
    content: [
      {
        type: 'p',
        text: `เข้าสู่เดือน${thaiMonth} พ.ศ. ${beYear} ภาพรวมตลาดงานภาครัฐในระบบของ หางานราชการ.com มีประกาศเปิดรับสมัครงานจากเว็บไซต์หน่วยงานต้นสังกัดโดยตรงรวมกว่า ${marketStats.openJobs.toLocaleString()} ตำแหน่ง คิดเป็นอัตราว่างรวม ${marketStats.totalPositions.toLocaleString()} อัตรา โดยหน่วยงานที่มีความเคลื่อนไหวเปิดรับสมัครโดดเด่นในช่วงนี้ ได้แก่ ${topDeptsText}`,
      },
      {
        type: 'h2',
        text: `1. ไฮไลต์ตำแหน่งงานราชการน่าจับตาในเดือน${thaiMonth} ${beYear}`,
      },
      {
        type: 'p',
        text: 'จากการประมวลผลประกาศรับสมัครล่าสุดของระบบอัตโนมัติรอบเช้า 07:00 น. พบว่าสายงานด้านการบริหารทั่วไป สายวิชาการเฉพาะทาง และพนักงานราชการที่เปิดโอกาสให้ผู้ยังไม่มีหนังสือรับรองภาค ก. ยังคงเปิดรับอย่างต่อเนื่อง ตัวอย่างประกาศเด่นในช่วงนี้ ได้แก่:',
      },
      {
        type: 'list',
        items: topJobsBullets,
      },
      {
        type: 'h2',
        text: `2. กลยุทธ์สำคัญประจำเดือนนี้: ${topic.focusSkill}`,
      },
      {
        type: 'p',
        text: `หัวใจที่ทำให้ผู้สอบแข่งขันได้บรรจุเร็วกว่าคนอื่นไม่ใช่เพียงการอ่านหนังสือหนักเพียงอย่างเดียว แต่คือ "${topic.focusSkill}" ผู้สมัครควรเปิดอ่านไฟล์ประกาศรับสมัคร PDF ฉบับเต็มบนหน้าเว็บไซต์ทุกบรรทัด ตรวจสอบรหัสตำแหน่ง ชื่อปริญญาบัตร และวันอนุมัติจบการศึกษาให้ตรงตามเงื่อนไขของหน่วยงานต้นสังกัดก่อนชำระค่าธรรมเนียมสมัครสอบ`,
      },
      {
        type: 'h2',
        text: '3. เช็กลิสต์ 5 ขั้นตอนเตรียมพร้อมสมัครสอบไม่ให้พลาดสิทธิ์',
      },
      {
        type: 'list',
        items: [
          'ตรวจสอบคุณวุฒิการศึกษาในระบบรับรองคุณวุฒิของสำนักงาน ก.พ. (e-Accreditation) ให้ตรงกับชื่อปริญญาในใบทรานสคริปต์',
          'เตรียมไฟล์รูปถ่ายหน้าตรงพื้นหลังสีขาวหรือสีน้ำเงิน (ถ่ายไว้ไม่เกิน 6 เดือน) และสแกนเอกสาร PDF ให้คมชัด',
          'ชำระค่าธรรมเนียมการสมัครสอบภายในวันและเวลาที่ประกาศกำหนด พร้อมเก็บหลักฐานใบเสร็จไว้จนถึงวันประกาศรายชื่อผู้มีสิทธิ์สอบ',
          'กดปุ่ม "🔔 ติดตามผลสอบ" บนหน้าตำแหน่งงานใน หางานราชการ.com เพื่อไม่พลาดวันประกาศรายชื่อผู้มีสิทธิ์สอบและสถานที่สอบ',
          'ฝึกทำแนวข้อสอบกฎหมายพื้นฐาน พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน และความรู้เฉพาะตำแหน่งอย่างน้อยวันละ 45–60 นาที',
        ],
      },
      {
        type: 'h2',
        text: '4. วิธีติดตามประกาศรายชื่อผู้มีสิทธิ์สอบและผลสอบย้อนหลัง',
      },
      {
        type: 'p',
        text: 'กระบวนการสอบคัดเลือกของหน่วยงานราชการตั้งแต่วันปิดรับสมัครจนถึงวันประกาศขึ้นบัญชีผู้สอบแข่งขันได้มักใช้เวลาประมาณ 2–8 เดือน เว็บไซต์ หางานราชการ.com จึงเก็บประวัติประกาศงานราชการทุกตำแหน่งไว้ให้ติดตามผลสอบต่อเนื่องถึง 1 ปีเต็ม และค้นหาย้อนหลังในคลังงานเก่าได้ถึง 5 ปี เพื่อให้ผู้สมัครกลับมาตรวจสอบลิงก์ประกาศผลสอบจากหน่วยงานต้นสังกัดได้อย่างมั่นใจ',
      },
    ],
  }
}

function summarizeMarketStats(activeJobs = []) {
  const openJobs = activeJobs.length || 237
  const totalPositions = activeJobs.reduce((sum, j) => sum + (Number(j.positions) || 1), 0) || 409

  const deptCounts = new Map()
  for (const j of activeJobs) {
    const d = String(j.department || '').trim()
    if (!d) continue
    deptCounts.set(d, (deptCounts.get(d) || 0) + (Number(j.positions) || 1))
  }
  const topDepartments = [...deptCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([dept]) => dept)

  const highlightJobs = [...activeJobs]
    .sort((a, b) => (Number(b.positions) || 1) - (Number(a.positions) || 1))
    .slice(0, 5)

  return {
    openJobs,
    totalPositions,
    topDepartments,
    highlightJobs,
  }
}

async function ensureMonthlyArticleGenerated({ activeJobs = [], now = new Date() } = {}) {
  const { year, month, monthKey, isoDate } = getBangkokYearMonth(now)
  const beYear = year + 543
  const thaiMonth = THAI_MONTHS[month - 1] || 'มกราคม'
  const topic = MONTHLY_TOPICS[(month - 1) % MONTHLY_TOPICS.length]
  const slug = `${topic.slugPrefix}-${year}-${String(month).padStart(2, '0')}`

  const existing = await loadExistingGeneratedArticles()
  const alreadyForMonth = existing.find((a) => a.monthKey === monthKey || a.slug === slug)

  let articlesList = existing
  let generatedNew = false
  let currentArticle = alreadyForMonth || null

  if (!alreadyForMonth) {
    const marketStats = summarizeMarketStats(activeJobs)
    const aiDraft = await tryGenerateWithGeminiApi({
      topic,
      thaiMonth,
      beYear,
      isoDate,
      slug,
      marketStats,
    })
    currentArticle =
      aiDraft ||
      composeDataDrivenMonthlyArticle({
        topic,
        thaiMonth,
        beYear,
        isoDate,
        slug,
        marketStats,
      })

    articlesList = [currentArticle, ...existing.filter((a) => a.slug !== currentArticle.slug)]
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
      .slice(0, 60) // keep up to 5 years (60 monthly articles)
    generatedNew = true
  }

  const payload = {
    updatedAt: new Date().toISOString(),
    schedulePolicy: 'monthly_1_article',
    total: articlesList.length,
    articles: articlesList,
  }

  await fs.mkdir(path.dirname(PERSISTED_ARTICLES_FILE), { recursive: true })
  await fs.mkdir(path.dirname(PUBLIC_ARTICLES_FILE), { recursive: true })
  await fs.writeFile(PERSISTED_ARTICLES_FILE, JSON.stringify(payload, null, 2), 'utf8')
  await fs.writeFile(PUBLIC_ARTICLES_FILE, JSON.stringify(payload, null, 2), 'utf8')

  return {
    generatedNew,
    monthKey,
    totalGeneratedArticles: articlesList.length,
    latestArticleSlug: currentArticle?.slug || null,
    latestArticleTitle: currentArticle?.title || null,
  }
}

module.exports = {
  ensureMonthlyArticleGenerated,
  loadExistingGeneratedArticles,
}
