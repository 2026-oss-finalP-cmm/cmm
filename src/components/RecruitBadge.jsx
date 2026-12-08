import { getRecruitStatus } from '../utils/recruit'

// 상태별 모양: 모집중=파란 바탕, 모집 예정=금색 테두리, 마감=회색
const STYLES = {
  open: 'text-white border-hgu-blue bg-hgu-blue',
  soon: 'text-hgu-gold border-hgu-gold bg-white',
  closed: 'text-gray-500 border-hgu-gray bg-gray-100',
}

// 모집 상태 표시: 모집중 (D-5) / 12.9 모집 시작 / 모집 마감
export default function RecruitBadge({ club, className = '' }) {
  // 오늘 날짜와 recruitStart/recruitEnd를 비교해 state(open|soon|closed)와 문구(D-day 포함)를 계산
  const { state, label } = getRecruitStatus(club)
  return (
    <span className={`inline-block whitespace-nowrap border rounded px-1.5 py-0.5 text-xs font-medium ${STYLES[state]} ${className}`}>
      {label}
    </span>
  )
}
