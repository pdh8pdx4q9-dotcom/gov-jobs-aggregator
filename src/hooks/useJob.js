import { useEffect, useState } from 'react'
import { JOBS } from '../data/jobs'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export function normalizeJob(job) {
  if (!job) return null

  return {
    ...job,
    id: Number(job.id),
    positions: Number(job.positions) || 0,
    tags: Array.isArray(job.tags)
      ? job.tags
      : typeof job.tags === 'string' && job.tags.trim()
        ? job.tags.split(',').map(tag => tag.trim()).filter(Boolean)
        : [],
    url: typeof job.url === 'string' ? job.url.trim() : '',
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

    const fallbackJob = normalizeJob(JOBS.find(item => item.id === Number(id)))
    setLoading(true)

    fetch(`${API_BASE}/api/jobs/${id}`, { signal: AbortSignal.timeout(3000) })
      .then(response => {
        if (!response.ok) throw new Error('API error')
        return response.json()
      })
      .then(data => {
        if (!cancelled) {
          setJob(normalizeJob(data))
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
