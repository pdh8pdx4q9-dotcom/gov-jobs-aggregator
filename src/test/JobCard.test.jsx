import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import JobCard from '../components/JobCard'

const mockJob = {
  id: 1,
  title: 'นักวิเคราะห์นโยบายและแผน',
  department: 'สำนักงบประมาณ',
  ministry: 'สำนักนายกรัฐมนตรี',
  category: 'central',
  region: 'national',
  location: 'กรุงเทพมหานคร',
  salary: '15,000 - 16,500 บาท',
  positions: 5,
  deadline: '2026-06-15',
  posted: '2026-05-01',
  requirements: 'ปริญญาตรีหรือสูงกว่า ทุกสาขา',
  education: 'ปริญญาตรี',
  type: 'ข้าราชการ',
  source: 'ก.พ.',
  url: 'https://job.ocsc.go.th/',
  tags: ['วิเคราะห์', 'วางแผน'],
  hot: false,
}

const renderCard = (props = {}) =>
  render(
    <MemoryRouter>
      <JobCard job={mockJob} isFav={false} onToggleFav={vi.fn()} {...props} />
    </MemoryRouter>
  )

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-05-18'))
})
afterEach(() => vi.useRealTimers())

describe('JobCard', () => {
  it('renders job title', () => {
    renderCard()
    expect(screen.getByText('นักวิเคราะห์นโยบายและแผน')).toBeInTheDocument()
  })

  it('makes the whole card link to the job detail page', () => {
    renderCard()
    expect(
      screen.getByRole('link', { name: 'ดูรายละเอียดตำแหน่ง นักวิเคราะห์นโยบายและแผน' })
    ).toHaveAttribute('href', '/job/1')
  })

  it('renders department', () => {
    renderCard()
    expect(screen.getByText('สำนักงบประมาณ')).toBeInTheDocument()
  })

  it('renders location', () => {
    renderCard()
    expect(screen.getByText('กรุงเทพมหานคร')).toBeInTheDocument()
  })

  it('renders salary', () => {
    renderCard()
    expect(screen.getByText('15,000 - 16,500 บาท')).toBeInTheDocument()
  })

  it('renders position count', () => {
    renderCard()
    expect(screen.getByText(/5 อัตรา/)).toBeInTheDocument()
  })

  it('renders education requirement', () => {
    renderCard()
    expect(screen.getByText('ปริญญาตรี')).toBeInTheDocument()
  })

  it('shows open status for deadline > 7 days', () => {
    renderCard()
    expect(screen.getByText(/เปิดรับ/)).toBeInTheDocument()
  })

  it('shows soon status for deadline within 7 days', () => {
    const soonJob = { ...mockJob, deadline: '2026-05-23' }
    render(
      <MemoryRouter>
        <JobCard job={soonJob} isFav={false} onToggleFav={vi.fn()} />
      </MemoryRouter>
    )
    expect(screen.getByText(/เหลือ/)).toBeInTheDocument()
  })

  it('shows closed status for past deadline', () => {
    const closedJob = { ...mockJob, deadline: '2026-04-01' }
    render(
      <MemoryRouter>
        <JobCard job={closedJob} isFav={false} onToggleFav={vi.fn()} />
      </MemoryRouter>
    )
    expect(screen.getByText('หมดเขตรับสมัครแล้ว')).toBeInTheDocument()
    expect(screen.getByText(/หมดเขต 1 เม.ย. 69 รับสมัครแล้ว/)).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveAttribute('data-status', 'closed')
    expect(screen.getByRole('article')).toHaveClass('bg-red-50')
  })

  it('shows 🔥 Hot badge when job.hot=true', () => {
    renderCard({ job: { ...mockJob, hot: true } })
    expect(screen.getByText(/Hot/)).toBeInTheDocument()
  })

  it('does not show Hot badge when job.hot=false', () => {
    renderCard()
    expect(screen.queryByText(/Hot/)).not.toBeInTheDocument()
  })

  it('shows ★ when isFav=true', () => {
    renderCard({ isFav: true })
    const btn = screen.getByTitle('ลบจาก Wishlist')
    expect(btn).toBeInTheDocument()
    expect(btn).toHaveTextContent('★')
  })

  it('shows ☆ when isFav=false', () => {
    renderCard({ isFav: false })
    const btn = screen.getByTitle('เพิ่มใน Wishlist')
    expect(btn).toBeInTheDocument()
  })

  it('calls onToggleFav with job id when starred', () => {
    const onToggle = vi.fn()
    renderCard({ onToggleFav: onToggle })
    fireEvent.click(screen.getByTitle('เพิ่มใน Wishlist'))
    expect(onToggle).toHaveBeenCalledWith(1)
  })

  it('renders official agency logo such as Royal Thai Police exam logo', () => {
    renderCard({
      job: {
        ...mockJob,
        title: 'รับสมัครและสอบแข่งขันบุคคลภายนอกเข้าเป็นข้าราชการตำรวจ',
        department: 'กองการสอบ สำนักงานตำรวจแห่งชาติ',
        category: 'police',
      },
    })
    const logoImg = screen.getByRole('img', { name: /โลโก้ กองการสอบ สำนักงานตำรวจแห่งชาติ/ })
    expect(logoImg).toHaveAttribute('src', expect.stringContaining('police-edupol-official.png'))
  })

  it('hides null and literal "null" field values as empty strings instead of printing null', () => {
    const { container } = renderCard({
      job: {
        ...mockJob,
        location: 'null',
        salary: null,
        education: 'undefined',
      },
    })
    expect(container.textContent).not.toContain('null')
    expect(container.textContent).not.toContain('undefined')
  })

  it('fills inferred details for SOE jobs with missing fields and keeps exam-result badge out of title flow', () => {
    renderCard({
      job: {
        ...mockJob,
        title: 'การไฟฟ้านครหลวง — รับสมัครสอบคัดเลือกเพื่อบรรจุเป็นพนักงานวิศวกรไฟฟ้า',
        department: 'การไฟฟ้านครหลวง',
        category: 'soe',
        location: '',
        salary: '',
        positions: 1,
        education: '',
        exam_stage: 'result_announced',
      },
    })

    const badge = screen.getByText('🏆 ประกาศผลสอบแล้ว')
    expect(badge.className).not.toContain('absolute')
    expect(badge.parentElement.className).not.toContain('absolute')
    expect(screen.getByText('กรุงเทพฯ และปริมณฑล')).toBeInTheDocument()
    expect(screen.getByText('ตามโครงสร้างรัฐวิสาหกิจ')).toBeInTheDocument()
    expect(screen.getByText('ปริญญาตรี')).toBeInTheDocument()
  })
})
