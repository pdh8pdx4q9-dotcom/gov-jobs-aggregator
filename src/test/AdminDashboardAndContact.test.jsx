import { createRequire } from 'node:module'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboard from '../pages/AdminDashboard'
import Contact from '../pages/Contact'
import Footer from '../components/Footer'

const require = createRequire(import.meta.url)
const { loadMasterCsvRecords, parseCsvText } = require('../../server/masterSources')

describe('Master Excel source registry loader', () => {
  it('parses UTF-8 BOM CSV rows cleanly', () => {
    const parsed = parseCsvText('\uFEFFsource_id,url,agency_name_th\nWEB001,https://www.ocsc.go.th/,"สำนักงาน ก.พ."\n')
    expect(parsed).toEqual([
      {
        source_id: 'WEB001',
        url: 'https://www.ocsc.go.th/',
        agency_name_th: 'สำนักงาน ก.พ.',
      },
    ])
  })

  it('loads all master government websites, directories, portals, and supplemental feeds', async () => {
    const records = await loadMasterCsvRecords()
    expect(records.length).toBeGreaterThanOrEqual(80)
    expect(records.some((r) => r.source_id === 'WEB001')).toBe(true)
    expect(records.some((r) => r.source_id === 'WEB006' && r.scheduler_enabled)).toBe(true)
    expect(records.some((r) => r.source_id === 'AGY001')).toBe(true)
    expect(records.some((r) => r.source_id === 'PORT001')).toBe(true)
  })
})

describe('Footer, Contact, and AdminDashboard UI', () => {
  beforeEach(() => {
    globalThis.AbortSignal.timeout = vi.fn(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders only Develop By UP Thawatchai in Footer', () => {
    const { container } = render(<Footer />)
    expect(container.textContent.trim()).toBe('Develop By UP Thawatchai')
  })

  it('renders Contact page channels and trust standards', () => {
    render(
      <MemoryRouter>
        <Contact />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: /ช่องทางการติดต่อ/ })).toBeInTheDocument()
    expect(screen.getByText('siseof@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('sinjugu')).toBeInTheDocument()
    const qrImg = screen.getByRole('img', { name: /LINE QR Code ติดต่อทีมงาน/ })
    expect(qrImg).toHaveAttribute('src', expect.stringContaining('/line-qrcode.jpg'))
    expect(screen.getByRole('option', { name: 'ข้อเสนอแนะอื่นๆ' })).toBeInTheDocument()
  })

  it('renders AdminDashboard newly added jobs report from API', async () => {
    globalThis.fetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            kpi: {
              active_total_jobs: 225,
              open_jobs: 225,
              added_today: 18,
              synced_today: 225,
              added_last_7_days: 64,
              added_last_30_days: 225,
              archived_temp_db_jobs: 270,
            },
            recentAddedJobs: [
              {
                id: 501,
                title: 'กรมวิชาการเกษตร รับสมัครวิศวกรการเกษตรปฏิบัติการ',
                department: 'กรมวิชาการเกษตร',
                source: 'ศูนย์สรรหาและเลือกสรร สำนักงาน ก.พ. (WEB002)',
                positions: 2,
                deadline: '2027-01-22',
                created_at: '2026-12-24T07:00:00Z',
              },
            ],
            bySource: [],
            byCategory: [],
            ingestRuns: [],
            masterSourcesStats: {
              total_sources: 81,
              verified_sources: 7,
              scheduler_enabled_sources: 6,
            },
            masterSources: [],
            scheduler: {
              enabled: true,
              scheduleTime: '07:00',
              timeZone: 'Asia/Bangkok',
            },
          }),
      }),
    )

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminDashboard />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText('กรมวิชาการเกษตร รับสมัครวิศวกรการเกษตรปฏิบัติการ'),
    ).toBeInTheDocument()
    expect(screen.getByText('270')).toBeInTheDocument()
    expect(screen.getByText('81')).toBeInTheDocument()
  })
})
