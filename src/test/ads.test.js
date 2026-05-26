import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  consumeAdminSessionExpired,
  fetchAdminAds,
  getActiveAds,
  getAdminMode,
  getAdminToken,
  loadAds,
  saveAds,
  saveAdminRefreshToken,
  saveAdminToken,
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
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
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

function unsignedJwt(payload) {
  const encode = value => btoa(JSON.stringify(value))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.signature`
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

describe('admin session expiry', () => {
  it('keeps an API session when the JWT exp is still valid', () => {
    saveAdminToken(unsignedJwt({ sub: 'admin', role: 'admin', exp: 1780000000 }))

    expect(getAdminToken()).toContain('.signature')
    expect(getAdminMode()).toBe('api')
    expect(consumeAdminSessionExpired()).toBe(false)
  })

  it('clears an expired API session and records an expired notice', () => {
    saveAdminToken(unsignedJwt({ sub: 'admin', role: 'admin', exp: 1770000000 }))

    expect(getAdminToken()).toBe('')
    expect(getAdminMode()).toBe('')
    expect(localStorage.getItem('gov-jobs-admin-token')).toBeNull()
    expect(consumeAdminSessionExpired()).toBe(true)
  })

  it('does not expire legacy local sessions', () => {
    localStorage.setItem('gov-jobs-admin-session', 'local')

    expect(getAdminMode()).toBe('local')
    expect(consumeAdminSessionExpired()).toBe(false)
  })

  it('refreshes an expired access token before loading admin ads', async () => {
    saveAdminToken(unsignedJwt({ sub: 'admin', role: 'admin', exp: 1770000000 }))
    saveAdminRefreshToken('refresh-one')
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          token: unsignedJwt({ sub: 'admin', role: 'admin', exp: 1780000000 }),
          refreshToken: 'refresh-two',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ads: [baseAd] }),
      }))

    const ads = await fetchAdminAds()

    expect(ads).toHaveLength(1)
    expect(localStorage.getItem('gov-jobs-admin-refresh-token')).toBe('refresh-two')
    expect(fetch).toHaveBeenNthCalledWith(
      1,
      'http://localhost:4000/api/admin/refresh',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ refreshToken: 'refresh-one' }),
      }),
    )
  })

  it('retries once with a refreshed token after a 401 response', async () => {
    saveAdminToken(unsignedJwt({ sub: 'admin', role: 'admin', exp: 1780000000 }))
    saveAdminRefreshToken('refresh-one')
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          token: unsignedJwt({ sub: 'admin', role: 'admin', exp: 1780000000 }),
          refreshToken: 'refresh-two',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ads: [baseAd] }),
      }))

    const ads = await fetchAdminAds()

    expect(ads).toHaveLength(1)
    expect(fetch).toHaveBeenCalledTimes(3)
  })
})
