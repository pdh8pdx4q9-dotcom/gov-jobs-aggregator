import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { buildSeoMeta, toCanonicalUrl } from '../utils/seo'

const SITE_NAME = 'รวมงานราชการไทย'

export default function SEOHead({ job = null, article = null, pathname: pathnameProp }) {
  const location = useLocation()
  const pathname = pathnameProp ?? location.pathname
  const meta = buildSeoMeta(pathname, job, article)

  useEffect(() => {
    document.documentElement.lang = 'th'
    document.title = meta.title
    setMeta('description', meta.description)
    setMeta('robots', meta.robots)
    setMeta('og:title', meta.title, 'property')
    setMeta('og:description', meta.description, 'property')
    setMeta('og:type', meta.type, 'property')
    setMeta('og:site_name', SITE_NAME, 'property')
    setMeta('og:url', toCanonicalUrl(meta.canonicalPath), 'property')
    setMeta('twitter:card', 'summary_large_image')
    setLink('canonical', toCanonicalUrl(meta.canonicalPath))
  }, [meta.title, meta.description, meta.robots, meta.type, meta.canonicalPath])

  return null
}

function setMeta(name, content, attr = 'name') {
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
