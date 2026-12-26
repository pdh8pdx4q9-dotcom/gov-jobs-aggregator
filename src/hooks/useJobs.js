import { useState, useEffect } from 'react'
import { JOBS, getStatus } from '../data/jobs'
import { getLiveApiBase, getStaticDataUrl } from '../utils/apiConfig'
import { withEffectiveJobCategory } from '../utils/categoryClassifier'

export function useJobs(
  { search = '', category = 'all', region = 'all', sort = 'deadline', showClosed = false, includeArchived = false, enabled = true } = {}
) {
  const [jobs, setJobs] = useState([])
  const [stats, setStats] = useState(getMockStats())
  const [archivedMatchCount, setArchivedMatchCount] = useState(0)
  const [loading, setLoading] = useState(Boolean(enabled))
  const [error, setError] = useState(null)
  const [fromApi, setFromApi] = useState(false)

  useEffect(() => {
    let cancelled = false

    if (!enabled) return undefined

    setLoading(true)

    const apiBase = getLiveApiBase()
    const shouldSearchArchive = Boolean(search.trim()) || includeArchived

    async function loadStaticCloudFeed() {
      const snapResp = await fetch(getStaticDataUrl('live-jobs.json'), { signal: AbortSignal.timeout(4000) })
      if (!snapResp.ok) throw new Error('Snapshot unavailable')
      const snap = await snapResp.json()
      if (!Array.isArray(snap?.jobs)) throw new Error('Invalid snapshot')

      let archivedMatches = []
      if (shouldSearchArchive) {
        try {
          const archResp = await fetch(getStaticDataUrl('archived-jobs.json'), { signal: AbortSignal.timeout(3000) })
          if (archResp.ok) {
            const archData = await archResp.json()
            const archList = Array.isArray(archData?.jobs) ? archData.jobs : []
            archivedMatches = filterList(archList, { search, category, region, sort })
          }
        } catch {
          archivedMatches = []
        }
      }

      const activeFiltered = filterList(snap.jobs, { search, category, region, sort })

      // When user clicks a specific category (e.g. ท้องถิ่น or รัฐวิสาหกิจ) that has few active items,
      // supplement with recent historical items from archived-jobs.json so the category never looks empty
      if (!shouldSearchArchive && category !== 'all' && activeFiltered.length < 10) {
        try {
          const archResp = await fetch(getStaticDataUrl('archived-jobs.json'), { signal: AbortSignal.timeout(3000) })
          if (archResp.ok) {
            const archData = await archResp.json()
            const archList = Array.isArray(archData?.jobs) ? archData.jobs : []
            archivedMatches = filterList(archList, { search, category, region, sort }).slice(0, 12 - activeFiltered.length)
          }
        } catch {
          archivedMatches = []
        }
      }

      return {
        jobs: [...activeFiltered, ...archivedMatches],
        stats: normalizeStats(snap.stats, snap.jobs),
        archivedMatchCount: shouldSearchArchive ? archivedMatches.length : 0,
      }
    }

    const loadPromise = apiBase
      ? fetch(
          `${apiBase}/api/jobs?${new URLSearchParams({
            q: search,
            category,
            region,
            sort,
            showClosed: showClosed ? 'true' : 'false',
            includeArchived: includeArchived ? 'true' : 'false',
          })}`,
          { signal: AbortSignal.timeout(3500) },
        )
          .then((r) => {
            if (!r.ok) throw new Error('API error')
            return r.json()
          })
          .then((data) => ({
            jobs: (data.jobs || []).map(withEffectiveJobCategory),
            stats: normalizeStats(data.stats),
            archivedMatchCount: Number(data.archivedMatchCount) || 0,
          }))
          .catch(() => loadStaticCloudFeed())
      : loadStaticCloudFeed()

    loadPromise
      .then((result) => {
        if (!cancelled) {
          setJobs(result.jobs)
          setStats(result.stats)
          setArchivedMatchCount(result.archivedMatchCount)
          setFromApi(true)
          setError(null)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setJobs(filterList(JOBS, { search, category, region, sort }))
          setStats(getMockStats())
          setArchivedMatchCount(0)
          setFromApi(false)
          setError('ไม่สามารถเชื่อมต่อ API — ใช้ข้อมูล Offline')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [search, category, region, sort, showClosed, includeArchived, enabled])

  if (!enabled) {
    return {
      jobs: [],
      stats: getMockStats(),
      archivedMatchCount: 0,
      loading: false,
      error: null,
      fromApi: false,
    }
  }

  return { jobs, stats, archivedMatchCount, loading, error, fromApi }
}

function filterList(sourceJobs, { search, category, region, sort }) {
  let list = sourceJobs.map(withEffectiveJobCategory)
  if (category !== 'all') list = list.filter(j => j.category === category)
  if (region !== 'all') list = list.filter(j => j.region === region || j.region === 'national')
  if (search.trim()) {
    const q = search.toLowerCase()
    list = list.filter(j =>
      String(j.title || '').toLowerCase().includes(q) ||
      String(j.department || '').toLowerCase().includes(q) ||
      String(j.ministry || '').toLowerCase().includes(q) ||
      (j.tags || []).some(t => String(t).toLowerCase().includes(q))
    )
  }
  list.sort((a, b) => {
    if (sort === 'deadline') {
      if (!a.deadline && !b.deadline) return 0
      if (!a.deadline) return 1
      if (!b.deadline) return -1
      return new Date(a.deadline) - new Date(b.deadline)
    }
    if (sort === 'newest') return new Date(b.posted || 0) - new Date(a.posted || 0)
    if (sort === 'positions') return (Number(b.positions) || 0) - (Number(a.positions) || 0)
    return 0
  })
  return list
}

function getMockStats() {
  const today = new Date().toISOString().slice(0, 10)
  const latest = JOBS.reduce((acc, job) => {
    const posted = job.posted || acc
    return posted > acc ? posted : acc
  }, '1970-01-01')
  const addedToday = JOBS.filter(job => job.posted === today).length || JOBS.filter(job => job.posted === latest).length
  return {
    totalJobs: JOBS.length,
    openJobs: JOBS.filter(job => getStatus(job.deadline) !== 'closed').length,
    yearly2569Jobs: JOBS.length,
    addedToday,
    totalPositions: JOBS.reduce((sum, job) => sum + (Number(job.positions) || 0), 0),
    archivedJobs: 0,
    latestUpdate: latest,
    latestUpdateSource: 'offline_seed',
  }
}

function normalizeStats(stats = {}, sourceJobs = []) {
  const fallback = getMockStats()
  const latest = stats.latestUpdate || fallback.latestUpdate
  let addedToday = stats.addedToday
  if (addedToday === undefined || addedToday === null) {
    if (Array.isArray(sourceJobs) && sourceJobs.length > 0) {
      const today = new Date().toISOString().slice(0, 10)
      const latestDay = String(latest).slice(0, 10)
      addedToday =
        sourceJobs.filter(j => String(j.posted || '').slice(0, 10) === today).length ||
        sourceJobs.filter(j => String(j.posted || '').slice(0, 10) === latestDay).length ||
        sourceJobs.filter(j => String(j.created_at || '').slice(0, 10) === today).length
    } else {
      addedToday = 0
    }
  }
  const totalJobsNum = Number(stats.totalJobs ?? fallback.totalJobs)
  const yearly2569Num = Number(stats.yearly2569Jobs) || totalJobsNum
  return {
    totalJobs: totalJobsNum,
    openJobs: Number(stats.openJobs ?? fallback.openJobs),
    yearly2569Jobs: Math.max(yearly2569Num, Number(stats.openJobs ?? 0)),
    addedToday: Number(addedToday) || 0,
    totalPositions: Number(stats.totalPositions ?? fallback.totalPositions),
    archivedJobs: Number(stats.archivedJobs ?? 0),
    latestUpdate: latest,
    latestUpdateSource: stats.latestUpdateSource || fallback.latestUpdateSource,
  }
}
