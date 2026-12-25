import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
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
        deadline: '2027-06-15',
      },
    ],
    stats: {
      totalJobs: 66,
      openJobs: 61,
      addedToday: 14,
      totalPositions: 2432,
      latestUpdate: '2026-05-19',
      latestUpdateSource: 'ingest_run',
    },
    archivedMatchCount: 0,
    loading: false,
    error: null,
    fromApi: true,
  }),
}))

vi.mock('../components/JobCard', () => ({
  default: ({ job }) => <div>{job.title}</div>,
}))

describe('Home', () => {
  it('renders compact hero stats with addedToday, small authentic gov source line, and omits removed badges', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    )

    expect(screen.getByText('🟢 61 ตำแหน่งเปิดรับ')).toBeInTheDocument()
    expect(screen.getByText('✨ วันนี้อัปเดตใหม่ 14 ตำแหน่ง')).toBeInTheDocument()
    expect(screen.getByText('👥 2,432 อัตราว่าง')).toBeInTheDocument()
    expect(screen.getByText(/อัปเดตล่าสุด/)).toHaveTextContent('19 พ.ค. 2569')
    expect(screen.getByText(/แหล่งข้อมูลราชการแท้/)).toBeInTheDocument()

    // Removed per user instructions (#2, #8, #9)
    expect(screen.queryByText(/DB ingest/)).not.toBeInTheDocument()
    expect(screen.queryByText(/รวม 66 ตำแหน่ง/)).not.toBeInTheDocument()
    expect(screen.queryByText(/คัดกรองเฉพาะประกาศจากเว็บไซต์หน่วยงานภาครัฐโดยตรง/)).not.toBeInTheDocument()
    // Clicking ✨ วันนี้อัปเดตใหม่ opens the dedicated newly-added jobs filter view (#1)
    fireEvent.click(screen.getByRole('button', { name: /วันนี้อัปเดตใหม่ 14 ตำแหน่ง/ }))
    expect(screen.getByText(/รายการตำแหน่งงานใหม่ที่เพิ่งเพิ่ม\/อัปเดตล่าสุด/)).toBeInTheDocument()
  })
})
