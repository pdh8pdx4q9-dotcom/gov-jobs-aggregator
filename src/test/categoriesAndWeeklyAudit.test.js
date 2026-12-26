import { createRequire } from 'node:module'
import { describe, expect, it, vi } from 'vitest'
import { resolveEffectiveJobCategory } from '../utils/categoryClassifier'
import { toPrettyThaiShareUrl } from '../utils/shareLink'

const require = createRequire(import.meta.url)
const { inferJobCategory } = require('../../server/agencyLogos')
const { inspectUrlHealth, findOfficialReplacementForJob } = require('../../server/weeklyLinkAuditor')

describe('7-category classification, pretty Thai share URL, and weekly link auditor', () => {
  it('classifies multi-agency OCSC jobs into all 7 categories instead of forcing central', () => {
    const ocscSource = { name: 'ศูนย์สรรหาและเลือกสรร สำนักงาน ก.พ. (WEB002)', category: 'central' }

    expect(
      inferJobCategory({ department: 'สำนักงานศาลยุติธรรม', ministry: 'อื่น ๆ', title: 'นิติกรปฏิบัติการ' }, ocscSource),
    ).toBe('judge')
    expect(
      inferJobCategory({ department: 'สำนักงานอัยการสูงสุด', title: 'ธุรการ' }, ocscSource),
    ).toBe('judge')
    expect(
      inferJobCategory({ department: 'กองทัพไทย - กองบัญชาการกองทัพไทย', ministry: 'กระทรวงกลาโหม' }, ocscSource),
    ).toBe('police')
    expect(
      inferJobCategory({ department: 'กรมการแพทย์', ministry: 'กระทรวงสาธารณสุข' }, ocscSource),
    ).toBe('hospital')
    expect(
      inferJobCategory({ department: 'สำนักงานคณะกรรมการการอาชีวศึกษา', ministry: 'กระทรวงศึกษาธิการ' }, ocscSource),
    ).toBe('edu')
    expect(
      inferJobCategory({ department: 'สถาบันบัณฑิตพัฒนบริหารศาสตร์', title: 'นักวิชาการศึกษา' }, ocscSource),
    ).toBe('edu')
    expect(
      inferJobCategory({ department: 'เทศบาลนครเชียงใหม่', title: 'นายช่างโยธา' }, ocscSource),
    ).toBe('local')
    expect(
      inferJobCategory({ department: 'การไฟฟ้านครหลวง', title: 'วิศวกรไฟฟ้า' }, ocscSource),
    ).toBe('soe')

    expect(
      resolveEffectiveJobCategory({ category: 'central', department: 'สำนักงานศาลปกครอง', title: 'พนักงานคดีปกครอง' }),
    ).toBe('judge')
  })

  it('builds readable Thai share URLs with www.หางานราชการ.com instead of punycode', () => {
    expect(toPrettyThaiShareUrl('/')).toBe('https://www.หางานราชการ.com')
    expect(toPrettyThaiShareUrl('/job/814')).toBe('https://www.หางานราชการ.com/job/814')
    expect(toPrettyThaiShareUrl('/results', '?cat=police')).toBe('https://www.หางานราชการ.com/results?cat=police')
  })

  it('detects parked/gambling redirects and finds verified official replacement URLs', async () => {
    const parkedFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      url: 'https://some-expired-police-portal.org/',
      headers: new Map([['content-type', 'text/html']]),
      text: async () => '<script src="https://assets.abovedomains.com/javascript/forsale.min.js"></script>',
    }))

    const parkedCheck = await inspectUrlHealth('https://some-expired-police-portal.org/', {
      fetchImpl: parkedFetch,
    })
    expect(parkedCheck.healthy).toBe(false)
    expect(parkedCheck.reason).toBe('expired_parked_domain')

    const gamblingFetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      url: 'https://hijacked-agency.org/',
      headers: new Map([['content-type', 'text/html']]),
      text: async () => '<html><title>สล็อตเว็บตรง ufabet คาสิโนออนไลน์</title></html>',
    }))

    const gamblingCheck = await inspectUrlHealth('https://hijacked-agency.org/', {
      fetchImpl: gamblingFetch,
    })
    expect(gamblingCheck.healthy).toBe(false)
    expect(gamblingCheck.reason).toBe('gambling_content_detected')

    const replacement = findOfficialReplacementForJob({
      title: 'รับสมัครข้าราชการตำรวจ',
      department: 'สำนักงานตำรวจแห่งชาติ',
      category: 'police',
    })
    expect(replacement.url).toBe('https://admission.edupol.org/')
  })
})
