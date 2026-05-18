import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getDaysLeft, getStatus, JOBS, CATEGORIES, REGIONS } from '../data/jobs'

describe('JOBS data', () => {
  it('has at least 50 job listings', () => {
    expect(JOBS.length).toBeGreaterThanOrEqual(50)
  })

  it('every job has required fields', () => {
    JOBS.forEach(job => {
      expect(job).toHaveProperty('id')
      expect(job).toHaveProperty('title')
      expect(job).toHaveProperty('department')
      expect(job).toHaveProperty('ministry')
      expect(job).toHaveProperty('category')
      expect(job).toHaveProperty('region')
      expect(job).toHaveProperty('positions')
      expect(job).toHaveProperty('deadline')
      expect(job).toHaveProperty('salary')
    })
  })

  it('all job ids are unique', () => {
    const ids = JOBS.map(j => j.id)
    expect(new Set(ids).size).toBe(JOBS.length)
  })

  it('all positions are positive integers', () => {
    JOBS.forEach(job => {
      expect(job.positions).toBeGreaterThan(0)
      expect(Number.isInteger(job.positions)).toBe(true)
    })
  })

  it('CATEGORIES has ทั้งหมด as first item', () => {
    expect(CATEGORIES[0].id).toBe('all')
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(7)
  })

  it('REGIONS has ทุกภาค as first item', () => {
    expect(REGIONS[0].id).toBe('all')
    expect(REGIONS.length).toBeGreaterThanOrEqual(6)
  })
})

describe('getDaysLeft', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-05-18'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns positive for future deadline', () => {
    expect(getDaysLeft('2026-05-25')).toBe(7)
  })

  it('returns 0 for today deadline', () => {
    expect(getDaysLeft('2026-05-18')).toBe(0)
  })

  it('returns negative for past deadline', () => {
    expect(getDaysLeft('2026-05-10')).toBeLessThan(0)
  })
})

describe('getStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-05-18'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns "open" for deadline > 7 days away', () => {
    expect(getStatus('2026-05-30')).toBe('open')
  })

  it('returns "soon" for deadline within 7 days', () => {
    expect(getStatus('2026-05-24')).toBe('soon')
    expect(getStatus('2026-05-18')).toBe('soon')
  })

  it('returns "closed" for past deadline', () => {
    expect(getStatus('2026-05-01')).toBe('closed')
    expect(getStatus('2026-05-17')).toBe('closed')
  })
})
