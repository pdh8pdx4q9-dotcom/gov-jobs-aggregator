import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import AdminAds from '../pages/AdminAds'

describe('AdminAds', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders default campaigns and stats', () => {
    render(<AdminAds />)

    expect(screen.getByRole('heading', { name: 'จัดการโฆษณา' })).toBeInTheDocument()
    expect(screen.getByText('โหมดปัจจุบัน: localStorage fallback')).toBeInTheDocument()
    expect(screen.getByText('พื้นที่โฆษณาหน้าแรก')).toBeInTheDocument()
    expect(screen.getByText('แคมเปญทั้งหมด')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('validates required fields before saving', () => {
    render(<AdminAds />)

    fireEvent.click(screen.getByRole('button', { name: 'เพิ่มโฆษณา' }))

    expect(screen.getByText('กรอกชื่อแคมเปญ')).toBeInTheDocument()
    expect(screen.getByText('กรอกชื่อผู้ลงโฆษณา')).toBeInTheDocument()
    expect(screen.getByText('กรอกลิงก์ปลายทางหรืออีเมลติดต่อ')).toBeInTheDocument()
  })

  it('validates production URL rules before saving', () => {
    render(<AdminAds />)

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
    render(<AdminAds />)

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

    const firstOpenButton = screen.getAllByRole('button', { name: 'เปิด' })[0]
    fireEvent.click(firstOpenButton)

    expect(screen.getAllByText('active').length).toBeGreaterThan(0)
  })
})
