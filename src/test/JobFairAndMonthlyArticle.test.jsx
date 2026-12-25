import { createRequire } from 'node:module'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import JobFairPopup from '../components/JobFairPopup'

const require = createRequire(import.meta.url)
const { selectActiveJobFairs } = require('../../server/jobFairScraper')

describe('Truth-first Job Fair timing & popup rules', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('excludes expired events and prioritizes major/Bangkok fairs within the 21-day window', () => {
    const now = new Date('2026-12-25T05:00:00Z')
    const sampleFairs = [
      {
        id: 'past-krabi',
        title: 'งานนัดพบแรงงานกระบี่ (จบไปแล้ว)',
        province: 'กระบี่',
        scale: 'provincial',
        startDate: '2026-12-24',
        endDate: '2026-12-24',
      },
      {
        id: 'too-far-away',
        title: 'งานมหกรรมอาชีพอีก 45 วันข้างหน้า',
        province: 'กรุงเทพมหานคร',
        scale: 'national_major',
        startDate: '2027-02-15',
        endDate: '2027-02-16',
      },
      {
        id: 'provincial-soon',
        title: 'งานนัดพบแรงงานเชียงใหม่',
        province: 'เชียงใหม่',
        scale: 'provincial',
        startDate: '2027-01-04',
        endDate: '2027-01-04',
      },
      {
        id: 'bangkok-major',
        title: 'มหกรรมนัดพบแรงงานใหญ่ กรุงเทพมหานคร @ QSNCC',
        province: 'กรุงเทพมหานคร',
        scale: 'national_major',
        startDate: '2027-01-10',
        endDate: '2027-01-11',
      },
    ]

    const result = selectActiveJobFairs(sampleFairs, now)
    expect(result.upcomingFairs.map(f => f.id)).not.toContain('past-krabi')
    expect(result.upcomingFairs.map(f => f.id)).not.toContain('too-far-away')
    // Major Bangkok fair overrides smaller provincial fair (#9)
    expect(result.activePopupFair?.id).toBe('bangkok-major')
    expect(result.upcomingFairs).toHaveLength(2)
  })

  it('renders NO popup at all when no verified upcoming job fair exists', async () => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ activePopupFair: null, upcomingFairs: [] }),
      }),
    )

    const { container } = render(<JobFairPopup />)
    await new Promise(r => setTimeout(r, 30))
    expect(container.querySelector('[role="dialog"]')).toBeNull()
  })

  it('renders popup with official event details and link when a real upcoming fair is active', async () => {
    const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            activePopupFair: {
              id: 'bkk-job-fair-2027',
              title: 'งานนัดพบแรงงานกรุงเทพมหานคร JOB FAIR',
              organizer: 'สำนักงานจัดหางานกรุงเทพมหานคร',
              province: 'กรุงเทพมหานคร',
              venue: 'ศูนย์การประชุมแห่งชาติสิริกิติ์',
              startDate: tomorrow,
              endDate: tomorrow,
              timeText: '09:00 – 16:00 น.',
              daysUntilStart: 2,
              priorityScore: 115,
              url: 'https://www.doe.go.th/',
            },
            upcomingFairs: [],
          }),
      }),
    )

    render(<JobFairPopup />)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/งานนัดพบแรงงานกรุงเทพมหานคร JOB FAIR/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ดูรายละเอียดงาน & ลงทะเบียนที่เพจต้นทาง/ })).toHaveAttribute(
      'href',
      'https://www.doe.go.th/',
    )
  })
})
