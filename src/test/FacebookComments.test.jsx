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

  it('auto-connects Facebook comments plugin by default even without manual app id', () => {
    vi.stubEnv('VITE_FACEBOOK_APP_ID', '')
    globalThis.FB = {
      XFBML: {
        parse: vi.fn(),
      },
    }

    const { container } = render(<FacebookComments job={job} />)

    const plugin = container.querySelector('.fb-comments')
    expect(screen.getByRole('heading', { name: /ความคิดเห็นเกี่ยวกับตำแหน่งนี้/i })).toBeInTheDocument()
    expect(screen.getByText('Facebook เชื่อมต่ออัตโนมัติ')).toBeInTheDocument()
    expect(plugin).toHaveAttribute('data-href', 'https://หางานราชการ.com/job/999')
    expect(plugin).toHaveAttribute('data-numposts', '6')

    const script = document.getElementById('facebook-jssdk')
    expect(script).toHaveAttribute('src', expect.stringContaining('connect.facebook.net/th_TH/sdk.js#xfbml=1'))
    expect(document.getElementById('fb-root')).toBeInTheDocument()

    fireEvent.load(script)
    expect(globalThis.FB.XFBML.parse).toHaveBeenCalled()
  })

  it('shows disabled state when VITE_FACEBOOK_COMMENTS_ENABLED is explicitly false', () => {
    vi.stubEnv('VITE_FACEBOOK_COMMENTS_ENABLED', 'false')

    render(<FacebookComments job={job} />)

    expect(screen.getByText('ปิดการแสดงความคิดเห็นชั่วคราว')).toBeInTheDocument()
    expect(document.getElementById('facebook-jssdk')).not.toBeInTheDocument()
  })
})
