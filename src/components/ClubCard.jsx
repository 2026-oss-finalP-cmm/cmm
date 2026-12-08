import { Link } from 'react-router-dom'
import RecruitBadge from './RecruitBadge'
import { clubColor } from '../utils/clubColor'

// 동아리 카드. 누르면 동아리 페이지(/clubs/:id)로 이동
// mine=true 이면 이름 옆에 (내 동아리) 표시 (Home에서 로그인한 사용자의 clubIds로 판단)
export default function ClubCard({ club, mine = false }) {
  // 분과별 색(테두리·글자)을 utils/clubColor.js에서 받아 카드 위쪽 굵은 테두리에 쓴다
  const color = clubColor(club.category)
  return (
    <Link
      to={`/clubs/${club.id}`}
      className={`block border border-gray-200 border-t-4 ${color.border} rounded-md bg-white p-4 hover:shadow-md transition-shadow`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs"><b className={color.text}>{club.category}</b> <span className="text-gray-400">| {club.type}</span></span>
        <RecruitBadge club={club} />
      </div>
      <h3 className="mt-2 text-base font-bold text-hgu-black">
        {club.name}
        {mine && <span className="ml-1.5 text-xs font-medium text-hgu-gold">(내 동아리)</span>}
      </h3>
      <p className="mt-1 text-sm text-gray-600 line-clamp-2 min-h-10">{club.intro}</p>
      <p className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500 truncate">
        {/* 부원 수는 공식 자료에 없어서 값이 있을 때만 보여 준다 */}
        {club.place}{club.memberCount ? ` · 부원 ${club.memberCount}명` : ''} · {club.meetingTime}
      </p>
    </Link>
  )
}
