import { useEffect, useState } from 'react'
import { JOBS } from '../data/jobs'
import { getLiveApiBase, getStaticDataUrl } from '../utils/apiConfig'
import { cleanField } from '../utils/formatField'

export function normalizeJob(job) {
  if (!job) return null

  const rawId = String(job.id ?? '')
  const normalizedId = /^\d+$/.test(rawId) ? Number(rawId) : rawId

  return {
    ...job,
    id: normalizedId,
    title: cleanField(job.title),
    department: cleanField(job.department),
    ministry: cleanField(job.ministry),
    location: cleanField(job.location),
    salary: cleanField(job.salary),
    education: cleanField(job.education),
    type: cleanField(job.type),
    source: cleanField(job.source),
    requirements: cleanField(job.requirements),
    positions: Number(job.positions) || 0,
    tags: Array.isArray(job.tags)
      ? job.tags.map(cleanField).filter(Boolean)
      : typeof job.tags === 'string' && job.tags.trim()
        ? job.tags.split(',').map(tag => cleanField(tag)).filter(Boolean)
        : [],
    url: typeof job.url === 'string' ? cleanField(job.url) : '',
  }
}

export function useJob(id) {
  const hasId = Boolean(id)
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [fromApi, setFromApi] = useState(false)

  useEffect(() => {
    let cancelled = false

    if (!hasId) return undefined

    const fallbackJob = normalizeJob(JOBS.find(item => String(item.id) === String(id)))
    setLoading(true)

    const apiBase = getLiveApiBase()

    async function loadFromStaticSnapshots() {
      const targetFile = String(id).startsWith('arch-') ? 'archived-jobs.json' : 'live-jobs.json'
      const snapResp = await fetch(getStaticDataUrl(targetFile), { signal: AbortSignal.timeout(3500) })
      if (snapResp.ok) {
        const snap = await snapResp.json()
        const matched = Array.isArray(snap?.jobs)
          ? snap.jobs.find(item => String(item.id) === String(id))
          : null
        if (matched) return normalizeJob(matched)
      }
      if (targetFile !== 'archived-jobs.json') {
        const archResp = await fetch(getStaticDataUrl('archived-jobs.json'), { signal: AbortSignal.timeout(3000) })
        if (archResp.ok) {
          const arch = await archResp.json()
          const matchedArch = Array.isArray(arch?.jobs)
            ? arch.jobs.find(item => String(item.id) === String(id) || String(item.id) === `arch-${id}`)
            : null
          if (matchedArch) return normalizeJob(matchedArch)
        }
      }
      throw new Error('Not found in static snapshot')
    }

    const loadPromise = apiBase
      ? fetch(`${apiBase}/api/jobs/${id}`, { signal: AbortSignal.timeout(3500) })
          .then((response) => {
            if (!response.ok) throw new Error('API error')
            return response.json()
          })
          .then((data) => normalizeJob(data))
          .catch(() => loadFromStaticSnapshots())
      : loadFromStaticSnapshots()

    loadPromise
      .then((loaded) => {
        if (!cancelled) {
          setJob(loaded)
          setFromApi(true)
          setError(null)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setJob(fallbackJob)
          setFromApi(false)
          setError(fallbackJob ? 'ไม่สามารถเชื่อมต่อ API — ใช้ข้อมูล Offline' : 'ไม่พบตำแหน่งนี้')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [hasId, id])

  if (!hasId) {
    return {
      job: null,
      loading: false,
      error: 'ไม่พบรหัสตำแหน่ง',
      fromApi: false,
    }
  }

  return { job, loading, error, fromApi }
}
