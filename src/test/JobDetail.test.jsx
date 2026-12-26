import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import JobDetail from '../pages/JobDetail'

vi.mock('../hooks/useFavorites', () => ({
  useFavorites: () => ({
    isFav: () => false,
    toggle: vi.fn(),
  }),
}))

function renderJobDetail(path = '/job/999') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/job/:id" element={<JobDetail />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('JobDetail', () => {
  beforeEach(() => {
    globalThis.AbortSignal.timeout = vi.fn(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders apply link from API job detail', async () => {
    vi.stubEnv('VITE_FACEBOOK_APP_ID', '')
    globalThis.fetch = vi.fn((url) => {
      if (url.includes('/api/jobs/999')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            id: 999,
            title: 'นักวิชาการคอมพิวเตอร์',
            department: 'สำนักงานรัฐบาลดิจิทัล',
            ministry: 'สำนักนายกรัฐมนตรี',
            category: 'central',
            region: 'central',
            location: 'กรุงเทพมหานคร',
            salary: '18,000 บาท',
            positions: 2,
            deadline: '2026-06-20',
            posted: '2026-05-18',
            requirements: 'วุฒิ IT',
            education: 'ปริญญาตรี',
            type: 'ข้าราชการ',
            source: 'ก.พ.',
            apply_url: 'https://apply.ocsc.go.th/job/999',
            pdf_url: 'https://apply.ocsc.go.th/job/999/notice.pdf',
            url: 'https://job.ocsc.go.th/job/999',
            tags: ['ไอที', 'ดิจิทัล'],
            hot: false,
          }),
        })
      }

      if (url.includes('/api/jobs?')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            jobs: [
              {
                id: 1000,
                title: 'นักวิเคราะห์ระบบ',
                department: 'สำนักงานรัฐบาลดิจิทัล',
                ministry: 'สำนักนายกรัฐมนตรี',
                category: 'central',
                region: 'central',
                location: 'กรุงเทพมหานคร',
                salary: '19,500 บาท',
                positions: 1,
                deadline: '2026-06-28',
                posted: '2026-05-19',
                requirements: 'วุฒิ IT',
                education: 'ปริญญาตรี',
                type: 'ข้าราชการ',
                source: 'ก.พ.',
                url: 'https://job.ocsc.go.th/job/1000',
                tags: ['ระบบ'],
                hot: false,
              },
            ],
            stats: {
              totalJobs: 1,
              openJobs: 1,
              totalPositions: 1,
              latestUpdate: '2026-05-19',
            },
          }),
        })
      }

      return Promise.reject(new Error(`Unexpected fetch: ${url}`))
    })

    renderJobDetail()

    const link = await screen.findByRole('link', { name: /สมัครที่เว็บไซต์ต้นสังกัด/i })
    expect(link).toHaveAttribute('href', 'https://apply.ocsc.go.th/job/999')
    expect(screen.getByRole('link', { name: /เปิด PDF/i })).toHaveAttribute('href', 'https://apply.ocsc.go.th/job/999/notice.pdf')
    expect(screen.getByTitle('ประกาศรับสมัครฉบับ PDF')).toHaveAttribute('src', 'https://apply.ocsc.go.th/job/999/notice.pdf')

    fireEvent.click(screen.getByRole('button', { name: /ขยายอ่านเต็มจอ/i }))
    expect(screen.getByRole('dialog', { name: /อ่านเต็มจอ/i })).toBeInTheDocument()
    expect(screen.getByTitle('ประกาศรับสมัครฉบับ PDF (เต็มจอ)')).toHaveAttribute('src', 'https://apply.ocsc.go.th/job/999/notice.pdf')
    fireEvent.click(screen.getByRole('button', { name: /ปิดเต็มจอ/i }))
    expect(screen.queryByRole('dialog', { name: /อ่านเต็มจอ/i })).not.toBeInTheDocument()
    expect(screen.getByText('ข้อมูลล่าสุดจากฐานข้อมูล')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /ความคิดเห็นเกี่ยวกับตำแหน่งนี้/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /เชื่อม Facebook/i })).toBeInTheDocument()
    expect(screen.queryByText(/Quick Recap/i)).not.toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /นักวิเคราะห์ระบบ/i })).toHaveAttribute('href', '/job/1000')
  })

  it('falls back to offline mock data when API fails', async () => {
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('offline')))

    renderJobDetail('/job/1')

    await waitFor(() => {
      expect(screen.getByText('นักวิเคราะห์นโยบายและแผน')).toBeInTheDocument()
    })

    expect(screen.getByText(/ใช้ข้อมูล Offline/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /สมัครที่เว็บไซต์ต้นสังกัด/i })).toHaveAttribute('href', 'https://job.ocsc.go.th/')
  })

  it('falls back to matched source URL when API returns an unsafe direct URL', async () => {
    globalThis.fetch = vi.fn((url) => {
      if (url.includes('/api/jobs/999')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            id: 999,
            title: 'นักวิชาการคอมพิวเตอร์',
            department: 'สำนักงานรัฐบาลดิจิทัล',
            ministry: 'สำนักนายกรัฐมนตรี',
            category: 'central',
            region: 'central',
            location: 'กรุงเทพมหานคร',
            salary: '18,000 บาท',
            positions: 2,
            deadline: '2026-06-20',
            posted: '2026-05-18',
            requirements: 'วุฒิ IT',
            education: 'ปริญญาตรี',
            type: 'ข้าราชการ',
            source: 'ก.พ.',
            url: 'javascript:alert(1)',
            tags: ['ไอที', 'ดิจิทัล'],
            hot: false,
          }),
        })
      }

      if (url.includes('/api/jobs?')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            jobs: [],
            stats: {
              totalJobs: 0,
              openJobs: 0,
              totalPositions: 0,
              latestUpdate: '2026-05-19',
            },
          }),
        })
      }

      return Promise.reject(new Error(`Unexpected fetch: ${url}`))
    })

    renderJobDetail()

    const link = await screen.findByRole('link', { name: /สมัครที่เว็บไซต์ต้นสังกัด/i })
    expect(link).toHaveAttribute('href', 'https://job.ocsc.go.th/')
  })
})
