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
    document.body.innerHTML = ''
    delete globalThis.FB
  })

  it('shows a production configuration fallback when Facebook app id is missing', () => {
    vi.stubEnv('VITE_FACEBOOK_APP_ID', '')

    render(<FacebookComments job={job} />)

    expect(screen.getByRole('heading', { name: /ความคิดเห็นเกี่ยวกับตำแหน่งนี้/i })).toBeInTheDocument()
    expect(screen.getByText('รอเชื่อมต่อ Facebook')).toBeInTheDocument()
    expect(screen.getByText(/ระบบความคิดเห็นจะเปิดหลังยืนยัน Facebook App/)).toBeInTheDocument()
    expect(document.getElementById('facebook-jssdk')).not.toBeInTheDocument()
  })

  it('renders Facebook comments plugin markup and loads the SDK when configured', () => {
    vi.stubEnv('VITE_FACEBOOK_APP_ID', '123456789')
    globalThis.FB = {
      XFBML: {
        parse: vi.fn(),
      },
    }

    const { container } = render(<FacebookComments job={job} />)

    const plugin = container.querySelector('.fb-comments')
    expect(screen.getByText('Facebook พร้อมใช้งาน')).toBeInTheDocument()
    expect(plugin).toHaveAttribute('data-href', 'https://upthawatchai.github.io/gov-jobs-aggregator/#/job/999')
    expect(plugin).toHaveAttribute('data-numposts', '6')

    const script = document.getElementById('facebook-jssdk')
    expect(script).toHaveAttribute('src', expect.stringContaining('connect.facebook.net/th_TH/sdk.js'))
    expect(script).toHaveAttribute('src', expect.stringContaining('appId=123456789'))
    expect(document.getElementById('fb-root')).toBeInTheDocument()

    fireEvent.load(script)
    expect(globalThis.FB.XFBML.parse).toHaveBeenCalled()
  })
})
