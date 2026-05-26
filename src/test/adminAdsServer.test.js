import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const {
  clearRefreshSessions,
  createRefreshSession,
  rotateRefreshSession,
  signJwt,
  verifyJwt,
} = require('../../server/adminAuth')
const { validateAdPayload } = require('../../server/adminAds')

describe('server admin ads helpers', () => {
  it('signs and verifies admin JWT payloads', () => {
    const token = signJwt({ sub: 'admin', role: 'admin' }, 'test-secret', 60)
    const payload = verifyJwt(token, 'test-secret')

    expect(payload.sub).toBe('admin')
    expect(payload.role).toBe('admin')
    expect(verifyJwt(token, 'wrong-secret')).toBeNull()
  })

  it('validates ad payloads before database writes', () => {
    const { errors } = validateAdPayload({
      title: 'Sponsor',
      advertiser: 'UP',
      placement: 'home_top',
      targetUrl: 'http://example.com',
      imageUrl: 'http://example.com/banner.png',
      startsAt: '2026-06-20',
      endsAt: '2026-05-20',
      status: 'active',
    })

    expect(errors.targetUrl).toBe('Target URL must be https:// or mailto:')
    expect(errors.imageUrl).toBe('Image URL must use https://')
    expect(errors.endsAt).toBe('End date must not be before start date')
  })

  it('rotates refresh tokens and rejects reuse', () => {
    clearRefreshSessions()
    const refreshToken = createRefreshSession('admin', 60)
    const rotated = rotateRefreshSession(refreshToken, 60)

    expect(rotated.sub).toBe('admin')
    expect(rotated.refreshToken).not.toBe(refreshToken)
    expect(rotateRefreshSession(refreshToken, 60)).toBeNull()
  })

  it('rejects expired refresh tokens', () => {
    clearRefreshSessions()
    const refreshToken = createRefreshSession('admin', -1)

    expect(rotateRefreshSession(refreshToken, 60)).toBeNull()
  })
})
