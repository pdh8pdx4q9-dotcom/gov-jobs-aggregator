import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getActiveAds,
  loadAds,
  saveAds,
  trackClick,
  trackImpression,
} from '../services/ads'

const TODAY = '2026-05-26'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${TODAY}T00:00:00.000Z`))
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

const baseAd = {
  id: 10,
  title: 'Test Ad',
  advertiser: 'Tester',
  placement: 'home_top',
  targetUrl: 'https://example.com',
  imageUrl: '',
  startsAt: '2026-05-01',
  endsAt: '2026-06-30',
  status: 'active',
  impressions: 0,
  clicks: 0,
}

describe('getActiveAds', () => {
  it('returns active ad for the matching placement', () => {
    saveAds([baseAd])
    expect(getActiveAds('home_top')).toHaveLength(1)
  })

  it('excludes ads from a different placement', () => {
    saveAds([baseAd])
    expect(getActiveAds('home_middle')).toHaveLength(0)
  })

  it('excludes draft ads', () => {
    saveAds([{ ...baseAd, status: 'draft' }])
    expect(getActiveAds('home_top')).toHaveLength(0)
  })

  it('excludes ads that have not started yet', () => {
    saveAds([{ ...baseAd, startsAt: '2026-06-01' }])
    expect(getActiveAds('home_top')).toHaveLength(0)
  })

  it('excludes expired ads', () => {
    saveAds([{ ...baseAd, endsAt: '2026-05-01' }])
    expect(getActiveAds('home_top')).toHaveLength(0)
  })

  it('includes ad with no endsAt', () => {
    saveAds([{ ...baseAd, endsAt: '' }])
    expect(getActiveAds('home_top')).toHaveLength(1)
  })
})

describe('trackImpression', () => {
  it('increments impressions for a valid ad', () => {
    saveAds([baseAd])
    trackImpression(10)
    expect(loadAds().find(a => a.id === 10).impressions).toBe(1)
  })

  it('accumulates multiple impressions', () => {
    saveAds([baseAd])
    trackImpression(10)
    trackImpression(10)
    expect(loadAds().find(a => a.id === 10).impressions).toBe(2)
  })

  it('is a no-op for unknown ad id', () => {
    saveAds([baseAd])
    trackImpression(999)
    expect(loadAds().find(a => a.id === 10).impressions).toBe(0)
  })
})

describe('trackClick', () => {
  it('increments clicks for a valid ad', () => {
    saveAds([baseAd])
    trackClick(10)
    expect(loadAds().find(a => a.id === 10).clicks).toBe(1)
  })

  it('is a no-op for unknown ad id', () => {
    saveAds([baseAd])
    trackClick(999)
    expect(loadAds().find(a => a.id === 10).clicks).toBe(0)
  })
})
