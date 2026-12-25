export const SITE_URL = import.meta.env?.VITE_SITE_URL || 'https://หางานราชการ.com/'
const DEFAULT_DESCRIPTION = 'ค้นหางานราชการ รัฐวิสาหกิจ และท้องถิ่นทั่วประเทศไทย พร้อมตัวกรองหมวดหมู่ พื้นที่ วันหมดเขต และลิงก์สมัครจากแหล่งต้นทาง'

const ROUTE_META = {
  '/': {
    title: 'รวมงานราชการไทย | ค้นหางานราชการล่าสุด',
    description: DEFAULT_DESCRIPTION,
  },
  '/favorites': {
    title: 'งานที่บันทึกไว้ | รวมงานราชการไทย',
    description: 'รวมตำแหน่งงานราชการที่คุณบันทึกไว้เพื่อกลับมาตรวจสอบวันหมดเขตและเงื่อนไขการสมัครได้เร็วขึ้น',
  },
  '/sources': {
    title: 'แหล่งสมัครงานราชการ | รวมงานราชการไทย',
    description: 'รวมแหล่งประกาศสมัครงานราชการและหน่วยงานต้นทางที่ควรตรวจสอบก่อนสมัครจริง',
  },
  '/notify': {
    title: 'แจ้งเตือนงานราชการ | รวมงานราชการไทย',
    description: 'ตั้งค่าความสนใจเพื่อเตรียมรับการแจ้งเตือนตำแหน่งงานราชการที่ตรงกับพื้นที่และคุณสมบัติของคุณ',
  },
  '/articles': {
    title: 'บทความเตรียมสมัครงานราชการ | รวมงานราชการไทย',
    description: 'รวมบทความแนวทางเตรียมตัวสมัครงานราชการ เทคนิคสอบสัมภาษณ์ และจิตวิทยา HR สำหรับผู้ที่ต้องการทำงานราชการ',
  },
  '/contact': {
    title: 'ติดต่อเรา | รวมงานราชการไทย',
    description: 'ช่องทางการติดต่อทีมงาน หางานราชการ.com แจ้งข่าวประกาศสอบราชการ และติดต่อลงโฆษณาประชาสัมพันธ์',
  },
  '/admin/dashboard': {
    title: 'รายงานตำแหน่งงานแอดมิน | รวมงานราชการไทย',
    description: 'รายงานตำแหน่งงานที่เพิ่มใหม่ สถานะ Scheduler และทะเบียนแหล่งข้อมูลราชการ',
    robots: 'noindex,nofollow',
  },
  '/admin/ads': {
    title: 'จัดการโฆษณา | รวมงานราชการไทย',
    description: 'หน้าแอดมินสำหรับเตรียมจัดการตำแหน่งโฆษณา แคมเปญ และสถานะการแสดงผลในเว็บรวมงานราชการไทย',
    robots: 'noindex,nofollow',
  },
}

export function buildSeoMeta(pathname = '/', job = null, article = null) {
  if (article) {
    return {
      title: `${article.title} | รวมงานราชการไทย`,
      description: article.summary,
      canonicalPath: `/articles/${article.slug}`,
      type: 'article',
      robots: 'index,follow',
    }
  }

  if (job) {
    const title = `${job.title} - ${job.department} | รวมงานราชการไทย`
    return {
      title,
      description: `รับสมัคร ${job.title} ${job.department} จำนวน ${job.positions} อัตรา หมดเขต ${formatDate(job.deadline)} ตรวจสอบเงื่อนไขและสมัครจากแหล่งต้นทาง`,
      canonicalPath: `/job/${job.id}`,
      type: 'article',
      robots: 'index,follow',
    }
  }

  const base = ROUTE_META[pathname] ?? ROUTE_META['/']
  return {
    ...base,
    canonicalPath: pathname,
    type: 'website',
    robots: base.robots ?? 'index,follow',
  }
}

export function toCanonicalUrl(path) {
  const cleanPath = path === '/' ? '' : `#${path}`
  return `${SITE_URL}${cleanPath}`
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
