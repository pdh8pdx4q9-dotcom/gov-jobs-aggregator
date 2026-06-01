import { useState, useEffect } from 'react'
import { JOBS, getStatus } from '../data/jobs'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export function useJobs(
  { search = '', category = 'all', region = 'all', sort = 'deadline', enabled = true } = {}
) {
  const [jobs, setJobs] = useState([])
  const [stats, setStats] = useState(getMockStats())
  const [loading, setLoading] = useState(Boolean(enabled))
  const [error, setError] = useState(null)
  const [fromApi, setFromApi] = useState(false)

  useEffect(() => {
    let cancelled = false

    if (!enabled) return undefined

    setLoading(true)

    const params = new URLSearchParams({ q: search, category, region, sort })

    fetch(`${API_BASE}/api/jobs?${params}`, { signal: AbortSignal.timeout(3000) })
      .then(r => {
        if (!r.ok) throw new Error('API error')
        return r.json()
      })
      .then(data => {
        if (!cancelled) {
          setJobs(data.jobs)
          setStats(normalizeStats(data.stats))
          setFromApi(true)
          setError(null)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          // fallback: filter mock data client-side
          setJobs(filterMock({ search, category, region, sort }))
          setStats(getMockStats())
          setFromApi(false)
          setError('ไม่สามารถเชื่อมต่อ API — ใช้ข้อมูล Offline')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [search, category, region, sort, enabled])

  if (!enabled) {
    return {
      jobs: [],
      stats: getMockStats(),
      loading: false,
      error: null,
      fromApi: false,
    }
  }

  return { jobs, stats, loading, error, fromApi }
}

function filterMock({ search, category, region, sort }) {
  let list = [...JOBS]
  if (category !== 'all') list = list.filter(j => j.category === category)
  if (region !== 'all') list = list.filter(j => j.region === region || j.region === 'national')
  if (search.trim()) {
    const q = search.toLowerCase()
    list = list.filter(j =>
      j.title.toLowerCase().includes(q) ||
      j.department.toLowerCase().includes(q) ||
      j.ministry.toLowerCase().includes(q) ||
      (j.tags || []).some(t => t.toLowerCase().includes(q))
    )
  }
  list.sort((a, b) => {
    if (sort === 'deadline') return new Date(a.deadline) - new Date(b.deadline)
    if (sort === 'newest') return new Date(b.posted) - new Date(a.posted)
    if (sort === 'positions') return b.positions - a.positions
    return 0
  })
  return list
}

function getMockStats() {
  return {
    totalJobs: JOBS.length,
    openJobs: JOBS.filter(job => getStatus(job.deadline) !== 'closed').length,
    totalPositions: JOBS.reduce((sum, job) => sum + (Number(job.positions) || 0), 0),
    latestUpdate: JOBS.reduce((latest, job) => {
      const posted = job.posted || latest
      return posted > latest ? posted : latest
    }, '1970-01-01'),
    latestUpdateSource: 'offline_seed',
  }
}

function normalizeStats(stats = {}) {
  const fallback = getMockStats()
  return {
    totalJobs: Number(stats.totalJobs ?? fallback.totalJobs),
    openJobs: Number(stats.openJobs ?? fallback.openJobs),
    totalPositions: Number(stats.totalPositions ?? fallback.totalPositions),
    latestUpdate: stats.latestUpdate || fallback.latestUpdate,
    latestUpdateSource: stats.latestUpdateSource || fallback.latestUpdateSource,
  }
}
