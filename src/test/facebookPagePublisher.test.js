import { createRequire } from 'node:module'
import { describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const {
  generateFacebookRecapPost,
  publishRecapToFacebookPage,
} = require('../../server/facebookPagePublisher')

describe('facebookPagePublisher', () => {
  it('generates an authentic Thai Facebook Page recap grouped by category from real scheduler jobs', () => {
    const recap = generateFacebookRecapPost({
      now: new Date('2026-12-28T07:00:00+07:00'),
      jobs: [
        {
          id: 101,
          title: 'สำนักงาน ก.พ. รับสมัครนักวิชาการคอมพิวเตอร์ปฏิบัติการ',
          department: 'สำนักงาน ก.พ.',
          category: 'central',
          positions: 12,
          deadline: '2027-01-15',
          posted: '2026-12-28',
        },
        {
          id: 102,
          title: 'เทศบาลนครเชียงใหม่ — ประกาศรับสมัครพนักงานจ้างตามภารกิจ',
          department: 'เทศบาลนครเชียงใหม่',
          category: 'local',
          positions: 4,
          deadline: '2027-01-10',
          posted: '2026-12-28',
        },
      ],
    })

    expect(recap.openJobsCount).toBe(2)
    expect(recap.addedTodayCount).toBe(2)
    expect(recap.totalPositions).toBe(16)
    expect(recap.message).toContain('ราชการส่วนกลาง')
    expect(recap.message).toContain('ท้องถิ่น / อบต. / เทศบาล / กทม.')
    expect(recap.message).toContain('https://www.หางานราชการ.com')
    expect(recap.message).toContain('#หางานราชการ')
  })

  it('publishes to Facebook Graph API when credentials are configured and reports pending_credentials otherwise', async () => {
    const recap = { message: 'ทดสอบโพสต์', link: 'https://www.หางานราชการ.com/' }

    const pending = await publishRecapToFacebookPage({ recap, env: {} })
    expect(pending.ok).toBe(false)
    expect(pending.status).toBe('pending_credentials')

    const mockFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ id: '123456_789012' }),
    }))
    const published = await publishRecapToFacebookPage({
      recap,
      env: {
        FACEBOOK_PAGE_ID: '123456',
        FACEBOOK_PAGE_ACCESS_TOKEN: 'EAAG_SECRET_TOKEN',
      },
      fetchImpl: mockFetch,
    })

    expect(published.ok).toBe(true)
    expect(published.status).toBe('published')
    expect(published.facebookPostId).toBe('123456_789012')
    expect(mockFetch).toHaveBeenCalledWith(
      'https://graph.facebook.com/v20.0/123456/feed',
      expect.objectContaining({ method: 'POST' }),
    )
  })
})
