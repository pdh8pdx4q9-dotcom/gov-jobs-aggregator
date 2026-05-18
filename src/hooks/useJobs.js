import { useState, useEffect } from 'react'
import { JOBS } from '../data/jobs'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export function useJobs({ search = '', category = 'all', region = 'all', sort = 'deadline' } = {}) {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [fromApi, setFromApi] = useState(false)

  useEffect(() => {
    let cancelled = false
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
          setFromApi(true)
          setError(null)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          // fallback: filter mock data client-side
          setJobs(filterMock({ search, category, region, sort }))
          setFromApi(false)
          setError('ไม่สามารถเชื่อมต่อ API — ใช้ข้อมูล Offline')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [search, category, region, sort])

  return { jobs, loading, error, fromApi }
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
