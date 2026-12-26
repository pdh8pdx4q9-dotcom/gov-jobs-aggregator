import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const indexHtmlPath = resolve('index.html')
const liveJobsPath = resolve('public/data/live-jobs.json')

let yearly2569Count = 558
try {
  const raw = await readFile(liveJobsPath, 'utf8')
  const parsed = JSON.parse(raw)
  const fromStats = Number(parsed?.stats?.yearly2569Jobs) || Number(parsed?.stats?.totalJobs)
  const fromArray = Array.isArray(parsed?.jobs) ? parsed.jobs.length : 0
  if (fromStats > 0) yearly2569Count = fromStats
  else if (fromArray > 0) yearly2569Count = fromArray
} catch {
  // retain fallback count when live-jobs.json has not been generated yet
}

const formattedCount = yearly2569Count.toLocaleString('th-TH')
const subLabel = `${formattedCount} ตำแหน่งที่เปิดรับทั้งปี 2569`
const baseDesc =
  'หางานราชการ งานราชการล่าสุด สอบราชการ พนักงานราชการ ลูกจ้างชั่วคราว รัฐวิสาหกิจ ท้องถิ่น อบต. เทศบาล สอบ ก.พ. และสอบตำรวจ รวบรวมประกาศรับสมัครจากเว็บไซต์หน่วยงานภาครัฐโดยตรง อัปเดตทุกเช้า 07:00 น.'

let html = await readFile(indexHtmlPath, 'utf8')

html = html.replace(
  /<title>[\s\S]*?<\/title>/i,
  `<title>www.หางานราชการ.com | รวมงานราชการไทย · ${subLabel}</title>`,
)

html = html.replace(
  /(<meta\s+name="description"\s+content=")[^"]*(")/i,
  `$1${subLabel} · ${baseDesc}$2`,
)

html = html.replace(
  /(<meta\s+property="og:title"\s+content=")[^"]*(")/i,
  `$1www.หางานราชการ.com | รวมงานราชการไทย · ${subLabel}$2`,
)

html = html.replace(
  /(<meta\s+property="og:description"\s+content=")[^"]*(")/i,
  `$1${subLabel} · ${baseDesc}$2`,
)

html = html.replace(
  /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i,
  `$1www.หางานราชการ.com | รวมงานราชการไทย · ${subLabel}$2`,
)

html = html.replace(
  /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
  `<script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "name": "หางานราชการ.com",
            "description": "${subLabel} — ศูนย์รวมประกาศรับสมัครงานราชการ รัฐวิสาหกิจ ท้องถิ่น และประกาศผลสอบทั่วประเทศ",
            "alternateName": ["รวมงานราชการไทย", "${subLabel}", "สอบราชการล่าสุด"],
            "url": "https://xn--12clj3d7bc4c0cbcc.com/",
            "inLanguage": "th-TH",
            "potentialAction": {
              "@type": "SearchAction",
              "target": "https://xn--12clj3d7bc4c0cbcc.com/?q={search_term_string}",
              "query-input": "required name=search_term_string"
            }
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "หางานราชการ.com",
                "item": "https://xn--12clj3d7bc4c0cbcc.com/"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "${subLabel}",
                "item": "https://xn--12clj3d7bc4c0cbcc.com/?year=2569"
              }
            ]
          }
        ]
      }
    </script>`,
)

await writeFile(indexHtmlPath, html, 'utf8')
console.log(`Injected Google SERP sub-label into index.html: "${subLabel}"`)
