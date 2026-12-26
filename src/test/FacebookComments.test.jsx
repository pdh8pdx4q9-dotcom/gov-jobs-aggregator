import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import FacebookComments from '../components/FacebookComments'

const job = {
  id: 999,
  title: 'นักวิชาการคอมพิวเตอร์',
}

describe('FacebookComments', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    localStorage.clear()
    document.body.innerHTML = ''
    delete globalThis.FB
  })

  it('renders เชื่อม Facebook button and opens real Facebook login popup + dialog when clicked', () => {
    vi.stubEnv('VITE_FACEBOOK_APP_ID', '')
    globalThis.FB = {
      XFBML: {
        parse: vi.fn(),
      },
    }
    const openSpy = vi.spyOn(globalThis, 'open').mockImplementation(() => ({ focus: vi.fn() }))

    const { container } = render(<FacebookComments job={job} />)

    const plugin = container.querySelector('.fb-comments')
    expect(screen.getByRole('heading', { name: /ความคิดเห็นเกี่ยวกับตำแหน่งนี้/i })).toBeInTheDocument()
    const connectBtn = screen.getByRole('button', { name: /เชื่อม Facebook/i })
    expect(connectBtn).toBeInTheDocument()
    expect(plugin).toHaveAttribute('data-href', 'https://หางานราชการ.com/job/999')
    expect(plugin).toHaveAttribute('data-numposts', '6')

    const script = document.getElementById('facebook-jssdk')
    expect(script).toHaveAttribute('src', expect.stringContaining('connect.facebook.net/th_TH/sdk.js#xfbml=1'))
    expect(document.getElementById('fb-root')).toBeInTheDocument()

    fireEvent.load(script)
    expect(globalThis.FB.XFBML.parse).toHaveBeenCalled()

    // Click "เชื่อม Facebook" -> opens real centered Facebook popup and confirmation modal
    fireEvent.click(connectBtn)
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('https://www.facebook.com/login.php'),
      'hgr_facebook_connect_popup',
      expect.stringContaining('width=600,height=680'),
    )
    expect(screen.getByRole('dialog', { name: /เชื่อมต่อบัญชี Facebook/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /ซิงก์บัญชี Facebook เสร็จสิ้น/i }))
    expect(screen.getByRole('button', { name: /เชื่อม Facebook แล้ว/i })).toBeInTheDocument()
  })

  it('shows disabled state when VITE_FACEBOOK_COMMENTS_ENABLED is explicitly false', () => {
    vi.stubEnv('VITE_FACEBOOK_COMMENTS_ENABLED', 'false')

    render(<FacebookComments job={job} />)

    expect(screen.getByText('ปิดการแสดงความคิดเห็นชั่วคราว')).toBeInTheDocument()
    expect(document.getElementById('facebook-jssdk')).not.toBeInTheDocument()
  })
})
