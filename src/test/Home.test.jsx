import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from '../pages/Home'

vi.mock('../hooks/useFavorites', () => ({
  useFavorites: () => ({
    isFav: () => false,
    toggle: vi.fn(),
  }),
}))

vi.mock('../hooks/useJobs', () => ({
  useJobs: () => ({
    jobs: [
      {
        id: 1,
        title: 'นักวิเคราะห์นโยบายและแผน',
        department: 'สำนักงบประมาณ',
        ministry: 'สำนักนายกรัฐมนตรี',
        category: 'central',
        region: 'national',
        location: 'กรุงเทพมหานคร',
        salary: '15,000 บาท',
        positions: 5,
        deadline: '2026-06-15',
      },
    ],
    stats: {
      totalJobs: 66,
      openJobs: 61,
      totalPositions: 2432,
      latestUpdate: '2026-05-19',
      latestUpdateSource: 'ingest_run',
    },
    loading: false,
    error: null,
    fromApi: true,
  }),
}))

vi.mock('../components/JobCard', () => ({
  default: ({ job }) => <div>{job.title}</div>,
}))

describe('Home', () => {
  it('renders hero stats from API-backed totals', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    )

    expect(screen.getByText('🟢 61 ตำแหน่งเปิดรับ')).toBeInTheDocument()
    expect(screen.getByText('📋 รวม 66 ตำแหน่ง')).toBeInTheDocument()
    expect(screen.getByText('👥 2,432 อัตราว่าง')).toBeInTheDocument()
    expect(screen.getByText(/อัปเดตล่าสุด/)).toHaveTextContent('19 พ.ค. 2569')
    expect(screen.getByText('🗄️ DB ingest')).toBeInTheDocument()
  })
})
