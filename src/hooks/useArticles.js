import { useEffect, useMemo, useState } from 'react'
import { articles as staticArticles } from '../data/articles'
import { getLiveApiBase, getStaticDataUrl } from '../utils/apiConfig'

let cachedDynamicArticles = null

export function useArticles(searchQuery = '') {
  const [dynamicArticles, setDynamicArticles] = useState(() => cachedDynamicArticles || [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const apiBase = getLiveApiBase()
      const urls = apiBase
        ? [`${apiBase}/api/articles`, getStaticDataUrl('generated-articles.json')]
        : [getStaticDataUrl('generated-articles.json')]

      for (const url of urls) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(3500) })
          if (!res.ok) continue
          const data = await res.json()
          const list = Array.isArray(data?.articles) ? data.articles : Array.isArray(data) ? data : []
          if (!cancelled && list.length > 0) {
            cachedDynamicArticles = list
            setDynamicArticles(list)
          }
          return
        } catch {
          // try fallback
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const allArticles = useMemo(() => {
    const map = new Map()
    for (const item of [...dynamicArticles, ...staticArticles]) {
      if (item?.slug && !map.has(item.slug)) {
        map.set(item.slug, item)
      }
    }
    return [...map.values()].sort((a, b) =>
      String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')),
    )
  }, [dynamicArticles])

  const filteredArticles = useMemo(() => {
    const q = String(searchQuery || '').trim().toLowerCase()
    if (!q) return allArticles
    return allArticles.filter((a) => {
      const bodyText = Array.isArray(a.content)
        ? a.content.map((b) => `${b.text || ''} ${(b.items || []).join(' ')}`).join(' ')
        : ''
      const hay = `${a.title || ''} ${a.summary || ''} ${a.category || ''} ${(a.keywords || []).join(' ')} ${bodyText}`.toLowerCase()
      return hay.includes(q)
    })
  }, [allArticles, searchQuery])

  return {
    articles: filteredArticles,
    allArticles,
  }
}
