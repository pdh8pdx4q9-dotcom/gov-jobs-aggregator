import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CookieConsent from '../components/CookieConsent'
import { verifyAdminPasswordHash } from '../services/ads'
import {
  buildLocalVisitorAnalyticsReport,
  getCookieConsent,
  saveCookieConsent,
  saveVisitorProfile,
  trackVisitorEvent,
} from '../services/visitorAnalytics'

describe('CookieConsent & Visitor Demographics Analytics', () => {
  beforeEach(() => {
    localStorage.clear()
    document.cookie = 'hgr_consent=; Max-Age=0; Path=/'
    document.cookie = 'hgr_vid=; Max-Age=0; Path=/'
    vi.restoreAllMocks()
  })

  it('renders PDPA cookie banner and records consent + optional age & gender profile', () => {
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true }))

    render(
      <MemoryRouter initialEntries={['/']}>
        <CookieConsent />
      </MemoryRouter>,
    )

    expect(screen.getByText(/เว็บไซต์นี้ใช้คุกกี้/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /ตั้งค่า \/ แนะนำงาน/ }))
    fireEvent.click(screen.getByRole('button', { name: 'ชาย' }))
    fireEvent.change(screen.getByLabelText('เลือกช่วงอายุ'), { target: { value: '25-34' } })
    fireEvent.change(screen.getByLabelText('เลือกวุฒิการศึกษา'), { target: { value: 'bachelor' } })
    fireEvent.click(screen.getByRole('button', { name: '✓ ยอมรับคุกกี้ทั้งหมด' }))

    expect(getCookieConsent()?.status).toBe('all')

    const report = buildLocalVisitorAnalyticsReport()
    expect(report.overview.total_unique_visitors).toBe(1)
    expect(report.byGender[0]).toMatchObject({ key: 'male', label: 'ชาย', count: 1 })
    expect(report.byAgeGroup[0]).toMatchObject({ key: '25-34', count: 1 })
    expect(report.byEducation[0]).toMatchObject({ key: 'bachelor', label: 'ปริญญาตรี', count: 1 })
  })

  it('does not track visitor demographics when user chooses essential cookies only', async () => {
    saveCookieConsent({ analytics: false, personalization: false })
    saveVisitorProfile({ gender: 'female', ageGroup: '18-24' })
    const tracked = await trackVisitorEvent({ eventType: 'pageview', path: '/' })
    expect(tracked).toBeNull()
    expect(buildLocalVisitorAnalyticsReport().overview.total_unique_visitors).toBe(0)
  })

  it('verifies admin PBKDF2 hash for configured admin account without storing plaintext', async () => {
    expect(await verifyAdminPasswordHash('sinjugu', 'sinjugu2536')).toBe(true)
    expect(await verifyAdminPasswordHash('sinjugu', 'wrong')).toBe(false)
    expect(await verifyAdminPasswordHash('admin', 'sinjugu2536')).toBe(false)
  })
})
