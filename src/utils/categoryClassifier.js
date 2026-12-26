const CATEGORY_RULES = [
  {
    category: 'police',
    keywords: [
      'สำนักงานตำรวจแห่งชาติ',
      'กองการสอบ',
      'กองบัญชาการศึกษา',
      'ตำรวจ',
      'นายสิบตำรวจ',
      'นายร้อยตำรวจ',
      'กองทัพบก',
      'กองทัพเรือ',
      'กองทัพอากาศ',
      'กองทัพไทย',
      'กองบัญชาการกองทัพไทย',
      'กระทรวงกลาโหม',
      'ปลัดกระทรวงกลาโหม',
      'ทหาร',
      'edupol.org',
      'policeadmission',
      '.mi.th',
    ],
  },
  {
    category: 'judge',
    keywords: [
      'สำนักงานศาลยุติธรรม',
      'ศาลยุติธรรม',
      'ศาลปกครอง',
      'ศาลรัฐธรรมนูญ',
      'ศาลทหาร',
      'ผู้พิพากษา',
      'ตุลาการ',
      'สำนักงานอัยการสูงสุด',
      'อัยการ',
      'กระทรวงยุติธรรม',
      'กรมสอบสวนคดีพิเศษ',
      'คดีพิเศษ',
      'กรมราชทัณฑ์',
      'กรมคุมประพฤติ',
      'กรมบังคับคดี',
      'กรมพินิจ',
      'สถาบันนิติวิทยาศาสตร์',
      'สำนักงาน ป.ป.ช.',
      'สำนักงาน ป.ป.ท.',
      'coj.go.th',
      'coj.thaijobjob.com',
      'op.thaijobjob.com',
      'ago.go.th',
      'ago.thaijobjob.com',
      'admincourt',
      'dsi.go.th',
      'dsi.thaijobjob.com',
    ],
  },
  {
    category: 'hospital',
    keywords: [
      'กระทรวงสาธารณสุข',
      'โรงพยาบาล',
      'สำนักการแพทย์',
      'สำนักอนามัย',
      'กรมควบคุมโรค',
      'กรมการแพทย์',
      'กรมอนามัย',
      'กรมสุขภาพจิต',
      'กรมวิทยาศาสตร์การแพทย์',
      'กรมสนับสนุนบริการสุขภาพ',
      'สำนักงานคณะกรรมการอาหารและยา',
      'หลักประกันสุขภาพแห่งชาติ',
      'สาธารณสุข',
      'พยาบาลวิชาชีพ',
      'สภากาชาดไทย',
      'สถาบันการแพทย์ฉุกเฉิน',
      'moph.go.th',
    ],
  },
  {
    category: 'edu',
    keywords: [
      'กระทรวงศึกษาธิการ',
      'สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน',
      'สำนักงานเขตพื้นที่การศึกษา',
      'สพฐ.',
      'สพป.',
      'สพม.',
      'อาชีวศึกษา',
      'ก.ค.ศ.',
      'กรมส่งเสริมการเรียนรู้',
      'กศน.',
      'สถาบันบัณฑิตพัฒนบริหารศาสตร์',
      'nida',
      'มหาวิทยาลัย',
      'ราชภัฏ',
      'ราชมงคล',
      'วิทยาลัย',
      'โรงเรียน',
      'ครูผู้ช่วย',
      'กระทรวงการอุดมศึกษา',
      'otepc',
      'obec.go.th',
      'moe.go.th',
      'mhesi.go.th',
      '.ac.th',
    ],
  },
  {
    category: 'local',
    keywords: [
      'กรมส่งเสริมการปกครองท้องถิ่น',
      'องค์การบริหารส่วนตำบล',
      'องค์การบริหารส่วนจังหวัด',
      'อบต.',
      'อบจ.',
      'เทศบาล',
      'เมืองพัทยา',
      'ท้องถิ่น',
      'กรุงเทพมหานคร',
      'สำนักงาน ก.ก.',
      'สำนักงานเขต',
      'bangkok.go.th',
      'bangkok.thaijobjob.com',
      'dla.go.th',
      'dla.thaijobjob.com',
    ],
  },
  {
    category: 'soe',
    keywords: [
      'การไฟฟ้านครหลวง',
      'การไฟฟ้าส่วนภูมิภาค',
      'การไฟฟ้าฝ่ายผลิต',
      'กฟน.',
      'กฟภ.',
      'กฟผ.',
      'การประปานครหลวง',
      'การประปาส่วนภูมิภาค',
      'กปน.',
      'กปภ.',
      'ธนาคารเพื่อการเกษตรและสหกรณ์',
      'ธ.ก.ส.',
      'ธนาคารออมสิน',
      'ธนาคารอาคารสงเคราะห์',
      'การรถไฟแห่งประเทศไทย',
      'รถไฟฟ้าขนส่งมวลชน',
      'การทางพิเศษ',
      'ท่าอากาศยานไทย',
      'วิทยุการบิน',
      'ไปรษณีย์ไทย',
      'โทรคมนาคมแห่งชาติ',
      'การท่าเรือ',
      'องค์การขนส่งมวลชนกรุงเทพ',
      'thai pbs',
      'thaipbs',
      'กระจายเสียงและแพร่ภาพสาธารณะ',
      'รัฐวิสาหกิจ',
    ],
  },
]

const VALID_CATS = new Set(['central', 'local', 'soe', 'edu', 'hospital', 'police', 'judge'])

export function resolveEffectiveJobCategory(job = {}) {
  if (!job) return 'central'
  if (job.category && job.category !== 'central' && VALID_CATS.has(job.category)) {
    return job.category
  }

  const agencyHay = [
    job.department,
    job.ministry,
    job.url,
    job.apply_url,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => agencyHay.includes(kw.toLowerCase()))) {
      return rule.category
    }
  }

  const fullHay = `${agencyHay} ${job.title || ''}`.toLowerCase()
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => fullHay.includes(kw.toLowerCase()))) {
      return rule.category
    }
  }

  return VALID_CATS.has(job.category) ? job.category : 'central'
}

export function withEffectiveJobCategory(job) {
  if (!job) return job
  const effective = resolveEffectiveJobCategory(job)
  if (effective === job.category) return job
  return { ...job, category: effective }
}
