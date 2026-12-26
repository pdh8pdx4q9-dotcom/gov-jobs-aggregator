import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { SOURCES } from '../data/jobs'
import { getApplyUrl, sanitizeExternalUrl } from '../utils/jobLinks'

const require = createRequire(import.meta.url)
const { resolveCanonicalApplyUrl } = require('../../server/jobLinks')

describe('jobLinks', () => {
  it('accepts only http and https URLs and blocks competitor, expired, and gambling domains', () => {
    expect(sanitizeExternalUrl(' https://example.com/apply ')).toBe('https://example.com/apply')
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('')
    expect(sanitizeExternalUrl('/relative/path')).toBe('')
    expect(sanitizeExternalUrl('https://www.ratchakarnjobs.com/job/1')).toBe('')
    expect(sanitizeExternalUrl('https://www.jobthai.com/th/jobs')).toBe('')
    expect(sanitizeExternalUrl('https://jobthai108.com/jobs')).toBe('')
    expect(sanitizeExternalUrl('https://www.thaijobsgov.com/')).toBe('')
    expect(sanitizeExternalUrl('https://policeadmission.org/')).toBe('')
    expect(sanitizeExternalUrl('https://www.bangkokexpressway.com/')).toBe('')
    expect(sanitizeExternalUrl('https://sscthailand.org/')).toBe('')
    expect(sanitizeExternalUrl('https://ufabet888.com/login')).toBe('')
    expect(sanitizeExternalUrl('https://pgslot-vip.net/')).toBe('')
    expect(sanitizeExternalUrl('https://www.doa.go.th/oard6 และ www.doa.go.th')).toBe('https://www.doa.go.th/oard6')
  })

  it('falls back to official source URL when direct link is missing or unsafe', () => {
    expect(getApplyUrl({ source: 'ก.พ.', url: 'javascript:alert(1)' }, SOURCES)).toBe('https://job.ocsc.go.th/')
    expect(getApplyUrl({ source: 'ตำรวจ', url: 'https://policeadmission.org/' }, SOURCES)).toBe('https://admission.edupol.org/')
    expect(getApplyUrl({ raw_source: 'การไฟฟ้านครหลวง' }, SOURCES)).toBe('https://mea.thaijobjob.com/')
  })

  it('prefers canonical apply_url from the API before the raw source URL', () => {
    expect(getApplyUrl({
      apply_url: 'https://apply.example.go.th/job/123',
      url: 'https://landing.example.go.th',
      source: 'ก.พ.',
    }, SOURCES)).toBe('https://apply.example.go.th/job/123')
  })

  it('resolves canonical apply URL strategy on the server', () => {
    expect(resolveCanonicalApplyUrl({
      apply_url: 'https://apply.example.go.th/job/123',
      url: 'https://landing.example.go.th',
      source: 'ก.พ.',
    })).toEqual({
      url: 'https://apply.example.go.th/job/123',
      strategy: 'apply_url',
    })

    expect(resolveCanonicalApplyUrl({
      url: 'https://landing.example.go.th/job/123',
      source: 'ก.พ.',
    })).toEqual({
      url: 'https://landing.example.go.th/job/123',
      strategy: 'url',
    })

    expect(resolveCanonicalApplyUrl({
      source: 'ก.พ.',
      url: 'javascript:alert(1)',
    })).toEqual({
      url: 'https://job.ocsc.go.th/',
      strategy: 'official_source',
    })

    expect(resolveCanonicalApplyUrl({
      source: 'Unknown source',
    })).toEqual({
      url: '',
      strategy: 'missing',
    })
  })
})
