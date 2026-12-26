export const SITE_URL = import.meta.env?.VITE_SITE_URL || 'https://หางานราชการ.com/'
export const ASCII_SITE_URL = 'https://xn--12clj3d7bc4c0cbcc.com/'
export const DEFAULT_OG_IMAGE = `${ASCII_SITE_URL}og-cover-2569.png`

const DEFAULT_DESCRIPTION =
  'หางานราชการ งานราชการล่าสุด สอบราชการ พนักงานราชการ ลูกจ้างชั่วคราว รัฐวิสาหกิจ ท้องถิ่น อบต. เทศบาล สอบ ก.พ. และสอบตำรวจ รวบรวมประกาศรับสมัครจากเว็บไซต์หน่วยงานภาครัฐโดยตรง อัปเดตทุกเช้า 07:00 น.'

const DEFAULT_KEYWORDS =
  'หางานราชการ, งานราชการล่าสุด, สอบราชการ, พนักงานราชการ, ลูกจ้างชั่วคราว, งานรัฐวิสาหกิจ, สอบท้องถิ่น, อบต, เทศบาล, สอบ ก.พ., สอบตำรวจ, ประกาศรับสมัครงานราชการ'

export const SEO_FAQS = [
  {
    question: 'เช็คประกาศหางานราชการล่าสุดจากหน่วยงานภาครัฐโดยตรงได้ที่ไหน?',
    answer:
      'สามารถค้นหาและตรวจสอบประกาศรับสมัครงานราชการล่าสุดได้ที่ หางานราชการ.com ซึ่งรวบรวมข้อมูลตรงจากเว็บไซต์ทางการของหน่วยงานราชการ (.go.th และ .or.th) อัปเดตอัตโนมัติทุกเช้าเวลา 07:00 น. พร้อมเอกสารประกาศ PDF ต้นฉบับ',
  },
  {
    question: 'ยังไม่ได้สอบ ก.พ. ภาค ก. สามารถสมัครงานราชการตำแหน่งไหนได้บ้าง?',
    answer:
      'ผู้ที่ยังไม่มีผลสอบภาค ก. ของสำนักงาน ก.พ. สามารถสมัครตำแหน่ง พนักงานราชการ, ลูกจ้างชั่วคราว, พนักงานกระทรวงสาธารณสุข, พนักงานมหาวิทยาลัย, งานรัฐวิสาหกิจ และสนามสอบเฉพาะทาง เช่น สอบตำรวจ หรือหน่วยงานที่จัดสอบภาค ก. พิเศษเองได้ทันที',
  },
  {
    question: 'ข้าราชการ พนักงานราชการ และลูกจ้างชั่วคราว แตกต่างกันอย่างไร?',
    answer:
      'ข้าราชการบรรจุแต่งตั้งมีสวัสดิการรักษาพยาบาลและบำเหน็จบำนาญตามกฎหมาย ส่วนพนักงานราชการเป็นสัญญาจ้างภาครัฐ (มักต่อสัญญาคราวละ 4 ปี) ได้สิทธิประกันสังคมและค่าตอบแทนเริ่มต้นสูงกว่าข้าราชการในวุฒิเดียวกัน ขณะที่ลูกจ้างชั่วคราวเหมาะสำหรับเก็บประสบการณ์ในหน่วยงานรัฐโดยไม่ต้องใช้ภาค ก.',
  },
  {
    question: 'การสมัครสอบราชการผ่าน หางานราชการ.com มีค่าธรรมเนียมเพิ่มเติมหรือไม่?',
    answer:
      'ไม่มีค่าบริการใดๆ ทั้งสิ้น หางานราชการ.com เป็นศูนย์รวมข้อมูลประกาศรับสมัครงานภาครัฐที่เชื่อมลิงก์ไปยังระบบรับสมัครจริงของหน่วยงานต้นสังกัดโดยตรง 100%',
  },
  {
    question: 'เช็คประกาศผลสอบราชการและรายชื่อผู้มีสิทธิ์สอบย้อนหลังได้ที่ไหน?',
    answer:
      'สามารถติดตามรายชื่อผู้มีสิทธิ์สอบ วันเวลาสถานที่สอบ และประกาศขึ้นบัญชีผู้สอบแข่งขันได้ที่เมนู "ประกาศผลสอบ" บน หางานราชการ.com โดยระบบเก็บประวัติประกาศของทุกหน่วยงานย้อนหลัง 1 ปีเต็ม พร้อมลิงก์ตรงสู่หน้าประกาศผลสอบของหน่วยงานต้นสังกัด',
  },
]

const ROUTE_META = {
  '/': {
    title: 'www.หางานราชการ.com | รวมงานราชการไทย งานราชการล่าสุด สอบราชการทั่วประเทศ',
    description: DEFAULT_DESCRIPTION,
    keywords: DEFAULT_KEYWORDS,
  },
  '/results': {
    title: 'ประกาศผลสอบราชการ รายชื่อผู้มีสิทธิ์สอบ วันเวลาสอบ ทุกหน่วยงาน | หางานราชการ.com',
    description: 'ติดตามประกาศผลสอบราชการ รายชื่อผู้มีสิทธิ์สอบ วันเวลาสถานที่สอบ และประกาศขึ้นบัญชีผู้สอบแข่งขันได้ จากเว็บไซต์หน่วยงานภาครัฐโดยตรง ย้อนหลัง 1 ปีเต็ม',
    keywords: 'ประกาศผลสอบราชการ, รายชื่อผู้มีสิทธิ์สอบ, ผลสอบ ก.พ., ผลสอบท้องถิ่น, ผลสอบตำรวจ, ขึ้นบัญชีข้าราชการ',
  },
  '/favorites': {
    title: 'งานที่บันทึกไว้ | รวมงานราชการไทย · หางานราชการ.com',
    description: 'รวมตำแหน่งงานราชการที่คุณบันทึกไว้เพื่อกลับมาตรวจสอบวันหมดเขตและเงื่อนไขการสมัครได้เร็วขึ้น',
    keywords: DEFAULT_KEYWORDS,
  },
  '/sources': {
    title: 'แหล่งสมัครงานราชการ เว็บไซต์หน่วยงานภาครัฐโดยตรง | หางานราชการ.com',
    description: 'รวมลิงก์แหล่งประกาศสมัครงานราชการ รัฐวิสาหกิจ ท้องถิ่น และเว็บไซต์หน่วยงานต้นสังกัด (.go.th) ที่เชื่อถือได้',
    keywords: 'เว็บสมัครงานราชการ, แหล่งสมัครสอบราชการ, เว็บไซต์หน่วยงานราชการ, job.ocsc.go.th',
  },
  '/notify': {
    title: 'แจ้งเตือนงานราชการใหม่รายวัน | หางานราชการ.com',
    description: 'ตั้งค่าความสนใจเพื่อเตรียมรับการแจ้งเตือนตำแหน่งงานราชการ พนักงานราชการ และรัฐวิสาหกิจที่ตรงกับวุฒิและจังหวัดของคุณ',
    keywords: 'แจ้งเตือนงานราชการ, ข่าวสอบราชการล่าสุด, หางานราชการตามจังหวัด',
  },
  '/articles': {
    title: 'บทความเตรียมสอบราชการ เทคนิคสอบสัมภาษณ์ & แนวทางราชการไทย | หางานราชการ.com',
    description: 'รวมบทความแนวทางเตรียมตัวสมัครงานราชการ เทคนิคสอบภาค ก. ภาค ข. และสอบสัมภาษณ์ภาค ค. สำหรับผู้ที่ต้องการบรรจุเข้ารับราชการ',
    keywords: 'เตรียมสอบราชการ, เทคนิคสอบสัมภาษณ์ราชการ, สอบภาค ก, แนวข้อสอบราชการ',
  },
  '/contact': {
    title: 'ติดต่อเรา & แจ้งข่าวประกาศรับสมัครงานราชการ | หางานราชการ.com',
    description: 'ช่องทางการติดต่อทีมงาน หางานราชการ.com แจ้งข่าวประกาศสอบราชการจากหน่วยงานภาครัฐ และติดต่อลงโฆษณาประชาสัมพันธ์',
    keywords: 'ติดต่อ หางานราชการ.com, แจ้งประกาศรับสมัครงานราชการ, ลงโฆษณางานราชการ',
  },
  '/admin/login': {
    title: 'เข้าสู่ระบบผู้ดูแล | หางานราชการ.com',
    description: 'ระบบเข้าสู่ระบบผู้ดูแลเว็บไซต์ หางานราชการ.com',
    robots: 'noindex,nofollow',
  },
  '/admin/dashboard': {
    title: 'รายงานตำแหน่งงานแอดมิน | รวมงานราชการไทย',
    description: 'รายงานตำแหน่งงานที่เพิ่มใหม่ สถิติผู้เข้าชม สถานะ Scheduler และทะเบียนแหล่งข้อมูลราชการ',
    robots: 'noindex,nofollow',
  },
  '/admin/ads': {
    title: 'จัดการโฆษณา | รวมงานราชการไทย',
    description: 'หน้าแอดมินสำหรับเตรียมจัดการตำแหน่งโฆษณา แคมเปญ และสถานะการแสดงผลในเว็บรวมงานราชการไทย',
    robots: 'noindex,nofollow',
  },
}

export function buildSeoMeta(pathname = '/', job = null, article = null, options = {}) {
  const yearly2569Count = Number(options?.yearly2569Count) || 0
  if (article) {
    return {
      title: `${article.title} | รวมงานราชการไทย`,
      description: article.summary,
      keywords: `${article.title}, เตรียมสอบราชการ, หางานราชการ`,
      canonicalPath: `/articles/${article.slug}`,
      type: 'article',
      robots: 'index,follow,max-image-preview:large,max-snippet:-1',
      image: DEFAULT_OG_IMAGE,
    }
  }

  if (job) {
    const dept = job.department ? ` ${job.department}` : ''
    const title = `${job.title} - ${job.department} | รวมงานราชการไทย`
    const positionsText = job.positions ? ` จำนวน ${job.positions} อัตรา` : ''
    return {
      title,
      description: `รับสมัคร ${job.title}${dept}${positionsText} หมดเขต ${formatDate(job.deadline)} ตรวจสอบเงื่อนไข อ่านประกาศ PDF ต้นฉบับ และสมัครจากเว็บไซต์หน่วยงานต้นสังกัดโดยตรง`,
      keywords: `${job.title}, ${job.department || ''}, สมัครงานราชการ, หางานราชการล่าสุด`.replace(/,\s*,/g, ','),
      canonicalPath: `/job/${job.id}`,
      type: 'article',
      robots: job.is_archived ? 'index,follow' : 'index,follow,max-image-preview:large,max-snippet:-1',
      image: toAbsoluteAssetUrl(job.logo_url) || DEFAULT_OG_IMAGE,
    }
  }

  const base = ROUTE_META[pathname] ?? ROUTE_META['/']
  if (pathname === '/' && yearly2569Count > 0) {
    const countLabel = `${yearly2569Count.toLocaleString('th-TH')} ตำแหน่งที่เปิดรับทั้งปี 2569`
    return {
      ...base,
      title: `www.หางานราชการ.com | รวมงานราชการไทย · ${countLabel}`,
      description: `${countLabel} · ${DEFAULT_DESCRIPTION}`,
      keywords: `${countLabel}, ${base.keywords || DEFAULT_KEYWORDS}`,
      canonicalPath: pathname,
      type: 'website',
      robots: base.robots ?? 'index,follow,max-image-preview:large,max-snippet:-1',
      image: DEFAULT_OG_IMAGE,
    }
  }
  return {
    ...base,
    keywords: base.keywords || DEFAULT_KEYWORDS,
    canonicalPath: pathname,
    type: 'website',
    robots: base.robots ?? 'index,follow,max-image-preview:large,max-snippet:-1',
    image: DEFAULT_OG_IMAGE,
  }
}

export function toCanonicalUrl(path = '/') {
  const base = String(SITE_URL || 'https://หางานราชการ.com/').replace(/\/$/, '')
  const normalizedPath = !path || path === '/' ? '/' : `/${String(path).replace(/^#?\/+/, '')}`
  return normalizedPath === '/' ? `${base}/` : `${base}${normalizedPath}`
}

export function toAsciiCanonicalUrl(path = '/') {
  const normalizedPath = !path || path === '/' ? '/' : `/${String(path).replace(/^#?\/+/, '')}`
  try {
    return new URL(normalizedPath, ASCII_SITE_URL).href
  } catch {
    return normalizedPath === '/' ? ASCII_SITE_URL : `${ASCII_SITE_URL.replace(/\/$/, '')}${normalizedPath}`
  }
}

export function buildStructuredData(pathname = '/', job = null, article = null, jobsList = [], options = {}) {
  if (String(pathname).startsWith('/admin')) return []
  const yearly2569Count = Number(options?.yearly2569Count) || 0
  const yearlyLabel = yearly2569Count > 0
    ? `${yearly2569Count.toLocaleString('th-TH')} ตำแหน่งที่เปิดรับทั้งปี 2569`
    : 'ประกาศรับสมัครงานราชการทั้งปี 2569'

  const graph = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${ASCII_SITE_URL}#website`,
      name: 'หางานราชการ.com',
      description: yearly2569Count > 0 ? `${yearlyLabel} — ${DEFAULT_DESCRIPTION}` : DEFAULT_DESCRIPTION,
      alternateName: ['รวมงานราชการไทย', yearlyLabel, 'สอบราชการล่าสุด', 'ศูนย์รวมประกาศงานราชการไทย'],
      url: ASCII_SITE_URL,
      inLanguage: 'th-TH',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${ASCII_SITE_URL}?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${ASCII_SITE_URL}#organization`,
      name: 'หางานราชการ.com',
      url: ASCII_SITE_URL,
      logo: `${ASCII_SITE_URL}favicon.svg`,
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'siseof@gmail.com',
        contactType: 'customer support',
        availableLanguage: ['Thai'],
      },
    },
  ]

  if (pathname === '/' && !job && !article) {
    if (yearly2569Count > 0) {
      graph.push(
        buildBreadcrumb([
          { name: 'หางานราชการ.com', path: '/' },
          { name: yearlyLabel, path: '/?year=2569' },
        ]),
      )
    }
    if (Array.isArray(jobsList) && jobsList.length > 0) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: yearlyLabel,
        numberOfItems: yearly2569Count || jobsList.length,
        itemListElement: jobsList.slice(0, 12).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${item.title} - ${item.department || 'หน่วยงานราชการ'}`,
          url: toAsciiCanonicalUrl(`/job/${item.id}`),
        })),
      })
    }
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: SEO_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    })
  }

  if (job) {
    const jobUrl = toAsciiCanonicalUrl(`/job/${job.id}`)
    const datePosted = toIsoDate(job.posted) || new Date().toISOString().slice(0, 10)
    const validThrough = toIsoDate(job.deadline)
    const parsedSalary = parseThaiSalaryRange(job.salary)
    const jobPosting = {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: job.title,
      description: buildJobPlainDescription(job),
      datePosted,
      ...(validThrough ? { validThrough: `${validThrough}T23:59:59+07:00` } : {}),
      employmentType: mapEmploymentType(job),
      directApply: false,
      url: jobUrl,
      totalJobOpenings: Number(job.positions) > 0 ? Number(job.positions) : 1,
      ...(parsedSalary
        ? {
            baseSalary: {
              '@type': 'MonetaryAmount',
              currency: 'THB',
              value: {
                '@type': 'QuantitativeValue',
                ...parsedSalary,
                unitText: 'MONTH',
              },
            },
          }
        : {}),
      hiringOrganization: {
        '@type': 'GovernmentOrganization',
        name: job.department || job.ministry || 'หน่วยงานราชการไทย',
        ...(toAbsoluteAssetUrl(job.logo_url) ? { logo: toAbsoluteAssetUrl(job.logo_url) } : {}),
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: job.location || 'ประเทศไทย',
          addressCountry: 'TH',
        },
      },
    }
    graph.push(jobPosting)
    graph.push(
      buildBreadcrumb([
        { name: 'หน้าแรก หางานราชการ', path: '/' },
        { name: job.department || 'ประกาศงานราชการ', path: '/sources' },
        { name: job.title, path: `/job/${job.id}` },
      ]),
    )
  } else if (article) {
    graph.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.summary,
      datePublished: toIsoDate(article.publishedAt) || '2026-05-20',
      inLanguage: 'th-TH',
      author: {
        '@type': 'Organization',
        name: 'หางานราชการ.com',
      },
      publisher: {
        '@type': 'Organization',
        name: 'หางานราชการ.com',
        logo: {
          '@type': 'ImageObject',
          url: `${ASCII_SITE_URL}favicon.svg`,
        },
      },
      mainEntityOfPage: toAsciiCanonicalUrl(`/articles/${article.slug}`),
    })
    graph.push(
      buildBreadcrumb([
        { name: 'หน้าแรก หางานราชการ', path: '/' },
        { name: 'บทความเตรียมสอบราชการ', path: '/articles' },
        { name: article.title, path: `/articles/${article.slug}` },
      ]),
    )
  } else if (pathname && pathname !== '/') {
    const currentMeta = ROUTE_META[pathname]
    if (currentMeta) {
      graph.push(
        buildBreadcrumb([
          { name: 'หน้าแรก หางานราชการ', path: '/' },
          { name: currentMeta.title.split('|')[0].trim(), path: pathname },
        ]),
      )
    }
  }

  return graph
}

function buildBreadcrumb(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAsciiCanonicalUrl(item.path),
    })),
  }
}

function buildJobPlainDescription(job) {
  const parts = [
    `ประกาศรับสมัครงานราชการ ตำแหน่ง ${job.title}`,
    job.department ? `สังกัด ${job.department}` : '',
    job.ministry ? `(${job.ministry})` : '',
    job.positions ? `จำนวน ${job.positions} อัตรา` : '',
    job.salary && job.salary !== 'null' ? `อัตราเงินเดือน/ค่าตอบแทน ${job.salary}` : '',
    job.qualification && job.qualification !== 'null' ? `คุณสมบัติ: ${job.qualification}` : '',
    job.deadline ? `ปิดรับสมัคร ${formatDate(job.deadline)}` : '',
  ].filter(Boolean)
  return parts.join(' · ')
}

function parseThaiSalaryRange(salaryText) {
  if (!salaryText) return null
  const matches = [...String(salaryText).matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,6})/g)]
    .map(m => Number(m[1].replaceAll(',', '')))
    .filter(n => n >= 4000 && n <= 300000)
  if (matches.length === 0) return null
  if (matches.length === 1) return { value: matches[0] }
  return {
    minValue: Math.min(...matches),
    maxValue: Math.max(...matches),
  }
}

function mapEmploymentType(job) {
  const text = `${job.employment_type || ''} ${job.title || ''}`
  if (/ชั่วคราว|รายวัน|เหมาบริการ/.test(text)) return 'TEMPORARY'
  if (/พนักงานราชการ|สัญญาจ้าง/.test(text)) return 'CONTRACTOR'
  return 'FULL_TIME'
}

function toAbsoluteAssetUrl(url) {
  if (!url || typeof url !== 'string') return ''
  if (/^https?:\/\//i.test(url)) return url
  if (url.startsWith('/')) return `${ASCII_SITE_URL.replace(/\/$/, '')}${url}`
  return ''
}

function toIsoDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function formatDate(value) {
  if (!value) return 'ไม่ระบุ'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'ไม่ระบุ'
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}
