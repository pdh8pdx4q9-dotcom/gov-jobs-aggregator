import { describe, expect, it } from 'vitest'
import { buildJobDetailInsights } from '../utils/jobRecap'
import { buildSeoMeta, buildStructuredData } from '../utils/seo'
import { getOfficialExamResultUrl } from '../utils/examResults'

describe('buildJobDetailInsights & 2569 SERP sub-label', () => {
  it('decodes OCSC raw_payload fields into age, gender, dates, education, location, and quick recap', () => {
    const insights = buildJobDetailInsights({
      id: 814,
      title: 'สำนักงานปลัดกระทรวง รับสมัครนักวิชาการสาธารณสุขปฏิบัติการ',
      department: 'สำนักงานปลัดกระทรวงสาธารณสุข',
      category: 'hospital',
      location: '',
      education: '',
      type: '',
      deadline: '2026-06-17',
      raw_payload: {
        position: 'นักวิชาการสาธารณสุขปฏิบัติการ',
        provinceIds: [12],
        educationLevelIds: [8],
        jobCategoryId: 1,
        jobTypeId: 2,
        jobLevelId: 5,
        applicationStart: '2026-05-25',
        applicationEnd: '2026-06-17',
        applicationStartPrint: '25 พ.ค. 2569',
        applicationEndPrint: '17 มิ.ย. 2569',
        civilJobEducation: 'ได้รับปริญญาตรี สาขาวิชาสาธารณสุขศาสตร์ หรือสาขาวิชาพยาบาลศาสตร์',
        civilJobKnowledge: 'ความรู้ด้านระบาดวิทยา การส่งเสริมสุขภาพ และกฎหมายสาธารณสุข',
        civilJobDescription: 'ปฏิบัติงานด้านวิชาการสาธารณสุขและการป้องกันควบคุมโรค',
      },
    })

    expect(insights.locationLabel).toBe('ชุมพร')
    expect(insights.educationLabel).toBe('ปริญญาตรี')
    expect(insights.applicationPeriod).toBe('25 พ.ค. 2569 – 17 มิ.ย. 2569')
    expect(insights.ageRequirement).toContain('18 ปีบริบูรณ์')
    expect(insights.genderRequirement).toContain('ชาย / หญิง')
    expect(insights.recap.careerOutcome).toContain('ข้าราชการพลเรือนสามัญ')
    expect(insights.recap.acceptedMajors).toContain('สาธารณสุขศาสตร์')
    expect(insights.recap.acceptedMajors).toContain('ภาค ก.')
    expect(insights.recap.examSubjects).toContain('ระบาดวิทยา')
  })

  it('builds Google SERP sub-label with cumulative 2569 job count', () => {
    const meta = buildSeoMeta('/', null, null, { yearly2569Count: 612 })
    expect(meta.title).toContain('612 ตำแหน่งที่เปิดรับทั้งปี 2569')
    expect(meta.description).toContain('612 ตำแหน่งที่เปิดรับทั้งปี 2569')

    const schemas = buildStructuredData('/', null, null, [{ id: 1, title: 'นิติกร', department: 'ก.พ.' }], {
      yearly2569Count: 612,
    })
    const itemList = schemas.find((s) => s['@type'] === 'ItemList')
    expect(itemList.name).toBe('612 ตำแหน่งที่เปิดรับทั้งปี 2569')
  })

  it('never returns expired policeadmission.org for police exam result links', () => {
    const url = getOfficialExamResultUrl({
      title: 'รับสมัครข้าราชการตำรวจ',
      department: 'กองการสอบ สำนักงานตำรวจแห่งชาติ',
      category: 'police',
      exam_result_url: 'https://policeadmission.org/',
    })
    expect(url).toBe('https://policeadmission.thaijobjob.com/')
  })
})
