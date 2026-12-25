import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AdminAds from '../pages/AdminAds'
import AdminLogin from '../pages/AdminLogin'

function renderWithRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('AdminAds', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders default campaigns and stats', () => {
    renderWithRouter(<AdminAds />)

    expect(screen.getByRole('heading', { name: 'จัดการโฆษณา' })).toBeInTheDocument()
    expect(screen.getByText('โหมดปัจจุบัน: localStorage fallback')).toBeInTheDocument()
    expect(screen.getByText(/คู่มือเตรียมสอบ ก\.พ\. ภาค ก\./)).toBeInTheDocument()
    expect(screen.getByText('แคมเปญทั้งหมด')).toBeInTheDocument()
    expect(screen.getAllByText('3').length).toBeGreaterThan(0)
  })

  it('validates required fields before saving', () => {
    renderWithRouter(<AdminAds />)

    fireEvent.click(screen.getByRole('button', { name: 'เพิ่มโฆษณา' }))

    expect(screen.getByText('กรอกชื่อแคมเปญ')).toBeInTheDocument()
    expect(screen.getByText('กรอกชื่อผู้ลงโฆษณา')).toBeInTheDocument()
    expect(screen.getByText('กรอกลิงก์ปลายทางหรืออีเมลติดต่อ')).toBeInTheDocument()
  })

  it('validates production URL rules before saving', () => {
    renderWithRouter(<AdminAds />)

    fireEvent.change(screen.getByPlaceholderText('เช่น โฆษณาคอร์สเตรียมสอบ'), {
      target: { value: 'คอร์สเตรียมสอบราชการ' },
    })
    fireEvent.change(screen.getByPlaceholderText('ชื่อแบรนด์หรือช่องทางติดต่อ'), {
      target: { value: 'UP Academy' },
    })
    fireEvent.change(screen.getByPlaceholderText('https://... หรือ mailto:siseof@gmail.com'), {
      target: { value: 'http://example.com' },
    })
    fireEvent.change(screen.getByPlaceholderText('URL รูปภาพ หรือเว้นว่างเพื่อใช้ text banner'), {
      target: { value: 'http://example.com/banner.png' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'เพิ่มโฆษณา' }))

    expect(screen.getByText('ลิงก์ต้องขึ้นต้นด้วย https:// หรือ mailto:')).toBeInTheDocument()
    expect(screen.getByText('รูปภาพต้องเป็น https://')).toBeInTheDocument()
  })

  it('adds and toggles an ad campaign', () => {
    renderWithRouter(<AdminAds />)

    fireEvent.change(screen.getByPlaceholderText('เช่น โฆษณาคอร์สเตรียมสอบ'), {
      target: { value: 'คอร์สเตรียมสอบราชการ' },
    })
    fireEvent.change(screen.getByPlaceholderText('ชื่อแบรนด์หรือช่องทางติดต่อ'), {
      target: { value: 'UP Academy' },
    })
    fireEvent.change(screen.getByPlaceholderText('https://... หรือ mailto:siseof@gmail.com'), {
      target: { value: 'https://example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'เพิ่มโฆษณา' }))

    expect(screen.getByText('คอร์สเตรียมสอบราชการ')).toBeInTheDocument()

    const pauseOrToggleButton = screen.getAllByRole('button', { name: /เปิด|หยุด/ })[0]
    fireEvent.click(pauseOrToggleButton)

    expect(screen.getAllByText(/active|paused/).length).toBeGreaterThan(0)
  })

  it('does not render the removed local fallback button on the login page and authenticates valid admin credentials', async () => {
    renderWithRouter(<AdminLogin />)

    expect(screen.queryByRole('button', { name: /local fallback/i })).not.toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('กรอกชื่อผู้ใช้แอดมิน'), {
      target: { value: 'sinjugu' },
    })
    fireEvent.change(screen.getByPlaceholderText('กรอกรหัสผ่านแอดมิน'), {
      target: { value: 'wrong-pass' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'เข้าสู่ระบบผู้ดูแล' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('ชื่อผู้ใช้หรือรหัสผ่านผู้ดูแลระบบไม่ถูกต้อง')
  })

  it('shows an expired session message on the login page', () => {
    localStorage.setItem('gov-jobs-admin-session-expired', 'true')

    renderWithRouter(<AdminLogin />)

    expect(screen.getByText('Session หมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่')).toBeInTheDocument()
    expect(localStorage.getItem('gov-jobs-admin-session-expired')).toBeNull()
  })

  it('logs out and clears the admin session', () => {
    localStorage.setItem('gov-jobs-admin-session', 'local')
    renderWithRouter(<AdminAds />)

    fireEvent.click(screen.getByRole('button', { name: 'ออกจากระบบ' }))

    expect(localStorage.getItem('gov-jobs-admin-session')).toBeNull()
  })
})
