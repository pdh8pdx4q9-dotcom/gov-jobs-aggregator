import { Link } from 'react-router-dom'
import { getDaysLeft, getStatus } from '../data/jobs'
import { cleanField, cleanJobHeading } from '../utils/formatField'
import { getExamStage } from '../utils/examResults'
import AgencyLogo from './AgencyLogo'

const CAT_COLORS = {
  central:   { bg: 'bg-blue-50',   border: 'border-l-blue-500',   icon: 'bg-blue-100' },
  local:     { bg: 'bg-green-50',  border: 'border-l-green-500',  icon: 'bg-green-100' },
  soe:       { bg: 'bg-purple-50', border: 'border-l-purple-500', icon: 'bg-purple-100' },
  edu:       { bg: 'bg-amber-50',  border: 'border-l-amber-500',  icon: 'bg-amber-100' },
  hospital:  { bg: 'bg-rose-50',   border: 'border-l-rose-500',   icon: 'bg-rose-100' },
  police:    { bg: 'bg-slate-50',  border: 'border-l-slate-500',  icon: 'bg-slate-100' },
  judge:     { bg: 'bg-indigo-50', border: 'border-l-indigo-500', icon: 'bg-indigo-100' },
}

const THAI_PROVINCES = [
  'กรุงเทพมหานคร', 'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร', 'ขอนแก่น', 'จันทบุรี',
  'ฉะเชิงเทรา', 'ชลบุรี', 'ชัยนาท', 'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง', 'ตราด',
  'ตาก', 'นครนายก', 'นครปฐม', 'นครพนม', 'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี',
  'นราธิวาส', 'น่าน', 'บึงกาฬ', 'บุรีรัมย์', 'ปทุมธานี', 'ประจวบคีรีขันธ์', 'ปราจีนบุรี', 'ปัตตานี',
  'พระนครศรีอยุธยา', 'พะเยา', 'พังงา', 'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์',
  'แพร่', 'ภูเก็ต', 'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน', 'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง',
  'ระยอง', 'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย', 'ศรีสะเกษ', 'สกลนคร', 'สงขลา', 'สตูล',
  'สมุทรปราการ', 'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี', 'สุโขทัย',
  'สุพรรณบุรี', 'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย', 'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ',
  'อุดรธานี', 'อุตรดิตถ์', 'อุทัยธานี', 'อุบลราชธานี',
]

function inferCardDetails(job, examStage) {
  const hay = `${job.title || ''} ${job.department || ''} ${job.requirements || ''}`
  const isExam = examStage === 'result_announced' || examStage === 'shortlist_announced'

  // 1. Location
  let location = cleanField(job.location)
  if (!location || location === 'ตามประกาศหน่วยงาน') {
    const matchedProvince = THAI_PROVINCES.find((p) => hay.includes(p))
    if (matchedProvince) {
      location = matchedProvince
    } else if (/การไฟฟ้านครหลวง|การประปานครหลวง|thai\s*pbs|วิทยุการบิน/.test(hay.toLowerCase())) {
      location = 'กรุงเทพฯ และปริมณฑล'
    } else if (/การไฟฟ้าส่วนภูมิภาค|ธ\.ก\.ส\.|เกษตรและสหกรณ์การเกษตร|การรถไฟ/.test(hay)) {
      location = 'ส่วนกลางและสาขาทั่วประเทศ'
    } else if (/การไฟฟ้าฝ่ายผลิต|กฟผ\./.test(hay)) {
      location = 'นนทบุรี / ทั่วประเทศ'
    } else {
      location = 'ตามประกาศหน่วยงาน'
    }
  }

  // 2. Salary
  let salary = cleanField(job.salary)
  if (!salary) {
    const salMatch = hay.match(/(\d{1,3}(?:,\d{3})+)\s*(?:-\s*\d{1,3}(?:,\d{3})+)?\s*บาท/)
    if (salMatch) {
      salary = salMatch[0]
    } else if (job.category === 'soe') {
      salary = 'ตามโครงสร้างรัฐวิสาหกิจ'
    } else if (job.category === 'local') {
      salary = 'ตามอัตราค่าตอบแทน อปท.'
    } else {
      salary = 'ตามโครงสร้างหน่วยงาน'
    }
  }

  // 3. Positions
  let positionsText
  const posInTitle = hay.match(/(?:จำนวน|รวม)\s*(\d{1,4})\s*อัตรา/) || hay.match(/(\d{1,4})\s*อัตรา/)
  const posNum = Number(job.positions) || 0
  if (posNum > 1) {
    positionsText = `${posNum.toLocaleString()} อัตรา`
  } else if (posInTitle) {
    positionsText = `${Number(posInTitle[1]).toLocaleString()} อัตรา`
  } else if (isExam) {
    positionsText = 'ดูรายชื่อในประกาศ'
  } else if (posNum === 1 && job.raw_payload?.positionAmount) {
    positionsText = '1 อัตรา'
  } else if (job.category === 'soe' || job.category === 'local') {
    positionsText = posNum > 0 ? `${posNum} อัตรา / ตามประกาศ` : 'หลายอัตรา (ตามประกาศ)'
  } else {
    positionsText = posNum > 0 ? `${posNum} อัตรา` : 'ตามประกาศ'
  }

  // 4. Education
  let education = cleanField(job.education)
  if (!education) {
    if (/ปริญญาเอก/.test(hay)) education = 'ปริญญาเอก'
    else if (/ปริญญาโท/.test(hay)) education = 'ปริญญาโท'
    else if (/ปริญญาตรี|คุณวุฒิระดับปริญญา|วิศวกร|นิติกร|นักวิชาการ|นักระบบงาน|นักบัญชี|ผู้ช่วยผู้พิพากษา|เภสัชกร|พยาบาลวิชาชีพ/.test(hay)) {
      education = 'ปริญญาตรี'
    } else if (/ต่ำกว่าปริญญา|ปวช\.|ปวส\.|ช่าง/.test(hay)) {
      education = 'ปวช. / ปวส.'
    } else if (/มัธยม|ม\.3|ม\.6/.test(hay)) {
      education = 'มัธยมศึกษา'
    } else {
      education = 'ตามวุฒิในประกาศ'
    }
  }

  return { location, salary, positionsText, education }
}

function StatusBadge({ deadline, examStage }) {
  if (examStage === 'result_announced') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
        ประกาศผลสอบ
      </span>
    )
  }
  if (examStage === 'shortlist_announced') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
        ประกาศรายชื่อสอบ
      </span>
    )
  }
  const status = getStatus(deadline)
  const days = getDaysLeft(deadline)
  if (status === 'closed') return <span className="tag-closed">หมดเขตรับสมัครแล้ว</span>
  if (days === null) return <span className="tag-open">ดูในประกาศ</span>
  if (status === 'soon') return <span className="tag-soon">⚡ เหลือ {days} วัน</span>
  return <span className="tag-open">เปิดรับ {days} วัน</span>
}

export default function JobCard({ job, isFav, onToggleFav }) {
  const colors = CAT_COLORS[job.category] || { bg: 'bg-white', border: 'border-l-gray-300', icon: 'bg-gray-100' }
  const status = getStatus(job.deadline)
  const examStage = getExamStage(job)
  const isExamAnnouncement = examStage === 'result_announced' || examStage === 'shortlist_announced'
  const isArchived = Boolean(job.is_archived)
  const isClosed = status === 'closed' && !isExamAnnouncement
  const details = inferCardDetails(job, examStage)
  const deadlineText = job.deadline
    ? new Date(job.deadline).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
      })
    : isExamAnnouncement
      ? 'เช็ครายละเอียดผลสอบ'
      : 'ตามประกาศ'

  const topBadge = isArchived ? (
    <span className="inline-flex items-center text-xs bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full font-semibold">
      📦 คลังงานเก่า (&gt;1 ปี)
    </span>
  ) : examStage === 'result_announced' ? (
    <span className="inline-flex items-center text-xs bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
      🏆 ประกาศผลสอบแล้ว
    </span>
  ) : examStage === 'shortlist_announced' ? (
    <span className="inline-flex items-center text-xs bg-indigo-100 text-indigo-800 border border-indigo-200 px-2.5 py-0.5 rounded-full font-semibold">
      📋 รายชื่อผู้มีสิทธิ์สอบ
    </span>
  ) : job.hot ? (
    <span className="inline-flex items-center text-xs bg-red-50 text-red-600 border border-red-100 px-2.5 py-0.5 rounded-full font-medium">
      🔥 Hot
    </span>
  ) : null

  return (
    <article
      data-status={status}
      className={`card border-l-4 ${
        isArchived
          ? 'bg-slate-50 border-slate-200 border-l-slate-400'
          : isClosed
            ? 'bg-red-50 border-red-200 border-l-red-600'
            : colors.border
      } hover:shadow-md transition-shadow group relative overflow-hidden flex flex-col justify-between`}
    >
      <Link
        to={`/job/${job.id}`}
        aria-label={`ดูรายละเอียดตำแหน่ง ${job.title}`}
        className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-thai-blue focus-visible:ring-offset-2"
      />

      <div>
        {/* Dedicated top badge row in normal flow — NEVER overlaps job title */}
        {topBadge && (
          <div className="relative z-10 pointer-events-none flex justify-end mb-2">
            {topBadge}
          </div>
        )}

        <div className="relative z-10 pointer-events-none flex items-start gap-3 mb-3">
          <AgencyLogo job={job} sizeClass="w-12 h-12" imgClass="w-10 h-10" />
          <div className="flex-1 min-w-0">
            <p className={`text-base font-bold ${isClosed ? 'text-red-950' : 'text-gray-900 group-hover:text-thai-blue'} transition-colors block leading-snug`}>
              {cleanJobHeading(job.title, job.department)}
            </p>
            <p className={`text-sm mt-0.5 font-medium truncate ${isClosed ? 'text-red-700' : 'text-gray-600'}`}>
              {cleanField(job.department)}
            </p>
          </div>
        </div>

        <div className={`relative z-10 pointer-events-none grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs sm:text-sm mb-3.5 ${isClosed ? 'text-red-800' : 'text-gray-600'}`}>
          <span className="flex items-center gap-1.5 truncate" title={details.location}>
            <span>📍</span> <span className="truncate">{details.location}</span>
          </span>
          <span className="flex items-center gap-1.5 truncate" title={details.salary}>
            <span>💰</span> <span className="truncate">{details.salary}</span>
          </span>
          <span className="flex items-center gap-1.5 truncate">
            <span>👥</span> <span className="truncate">{details.positionsText}</span>
          </span>
          <span className="flex items-center gap-1.5 truncate" title={details.education}>
            <span>🎓</span> <span className="truncate">{details.education}</span>
          </span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="pointer-events-none flex flex-wrap items-center gap-2 min-w-0">
          <StatusBadge deadline={job.deadline} examStage={examStage} />
          <span className={`text-xs truncate ${isClosed ? 'font-medium text-red-700' : 'text-gray-500'}`}>
            {isExamAnnouncement
              ? (job.posted
                  ? `ประกาศเมื่อ ${new Date(job.posted).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })}`
                  : deadlineText)
              : isClosed
                ? `หมดเขต ${deadlineText} รับสมัครแล้ว`
                : `หมดเขต ${deadlineText}`}
          </span>
        </div>
        <button
          onClick={() => onToggleFav(job.id)}
          className={`relative z-20 pointer-events-auto transition-all text-xl leading-none active:scale-95 shrink-0 ${
            isFav ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-400 group-hover:text-gray-400'
          }`}
          title={isFav ? 'ลบจาก Wishlist' : 'เพิ่มใน Wishlist'}
        >
          {isFav ? '★' : '☆'}
        </button>
      </div>
    </article>
  )
}
