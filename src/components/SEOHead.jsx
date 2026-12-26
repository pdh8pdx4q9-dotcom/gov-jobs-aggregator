import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { buildSeoMeta, buildStructuredData, toAsciiCanonicalUrl, toCanonicalUrl } from '../utils/seo'

const SITE_NAME = 'www.หางานราชการ.com'

export default function SEOHead({
  job = null,
  article = null,
  jobs = null,
  pathname: pathnameProp,
  yearly2569Count = 0,
}) {
  const location = useLocation()
  const pathname = pathnameProp ?? location.pathname
  const meta = buildSeoMeta(pathname, job, article, { yearly2569Count })

  useEffect(() => {
    const canonicalUrl = toCanonicalUrl(meta.canonicalPath)
    const asciiUrl = toAsciiCanonicalUrl(meta.canonicalPath)

    document.documentElement.lang = 'th'
    document.title = meta.title

    setMeta('description', meta.description)
    setMeta('keywords', meta.keywords || '')
    setMeta('robots', meta.robots)
    setMeta('author', 'UP Thawatchai · หางานราชการ.com')

    // Open Graph
    setMeta('og:title', meta.title, 'property')
    setMeta('og:description', meta.description, 'property')
    setMeta('og:type', meta.type, 'property')
    setMeta('og:site_name', SITE_NAME, 'property')
    setMeta('og:locale', 'th_TH', 'property')
    setMeta('og:url', asciiUrl, 'property')
    if (meta.image) {
      setMeta('og:image', meta.image, 'property')
      setMeta('og:image:secure_url', meta.image, 'property')
      if (meta.image.endsWith('.png')) {
        setMeta('og:image:type', 'image/png', 'property')
        setMeta('og:image:width', '1200', 'property')
        setMeta('og:image:height', '630', 'property')
      }
      setMeta('og:image:alt', `${SITE_NAME} ศูนย์รวมประกาศงานราชการ รัฐวิสาหกิจ ท้องถิ่น และผลสอบ`, 'property')
    }

    // Twitter Card
    setMeta('twitter:card', 'summary_large_image')
    setMeta('twitter:title', meta.title)
    setMeta('twitter:description', meta.description)
    if (meta.image) {
      setMeta('twitter:image', meta.image)
    }

    // Canonical & Hreflang
    setLink('canonical', canonicalUrl)
    setAlternateHreflang('th-TH', asciiUrl)
    setAlternateHreflang('x-default', asciiUrl)

    // Schema.org JSON-LD Structured Data (Google Jobs, ItemList, FAQPage, BreadcrumbList, WebSite)
    const schemas = buildStructuredData(pathname, job, article, jobs || [], { yearly2569Count })
    syncJsonLdScripts(schemas)
  }, [pathname, job, article, jobs, yearly2569Count, meta.title, meta.description, meta.keywords, meta.robots, meta.type, meta.canonicalPath, meta.image])

  return null
}

function setMeta(name, content, attr = 'name') {
  if (!content) return
  const selector = `meta[${attr}="${name}"]`
  let tag = document.head.querySelector(selector)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, name)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function setLink(rel, href) {
  let tag = document.head.querySelector(`link[rel="${rel}"]`)
  if (!tag) {
    tag = document.createElement('link')
    tag.setAttribute('rel', rel)
    document.head.appendChild(tag)
  }
  tag.setAttribute('href', href)
}

function setAlternateHreflang(hreflang, href) {
  const selector = `link[rel="alternate"][hreflang="${hreflang}"]`
  let tag = document.head.querySelector(selector)
  if (!tag) {
    tag = document.createElement('link')
    tag.setAttribute('rel', 'alternate')
    tag.setAttribute('hreflang', hreflang)
    document.head.appendChild(tag)
  }
  tag.setAttribute('href', href)
}

function syncJsonLdScripts(schemas = []) {
  document.head.querySelectorAll('script[data-seo-ld="true"]').forEach(el => el.remove())
  for (const schema of schemas) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute('data-seo-ld', 'true')
    script.textContent = JSON.stringify(schema)
    document.head.appendChild(script)
  }
}
