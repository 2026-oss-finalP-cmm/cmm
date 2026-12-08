import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, CalendarPlus, UserCheck, MapPin, ClipboardList, CheckCircle2, ArrowRight } from 'lucide-react'
import { useData } from '../context/DataContext'
import StatCard from '../components/StatCard'
import Skeleton from '../components/Skeleton'
import { currentMonthId, monthLabel } from '../utils/month'
import { formatDate } from '../utils/format'
import { currentSemester } from '../utils/semester'
import ClubBoard from '../features/board/ClubBoard'
import AttendanceDialog from '../features/attendance/AttendanceDialog'

export default function Dashboard({ author }) {
  const { loading, members, activity, pushToast } = useData()
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const navigate = useNavigate()
  const mid = currentMonthId()

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
    )
  }

  const semester = currentSemester()
  const activeMembers = members.filter((member) => member.status === 'active')
  const pendingMemberCount = activeMembers.filter((member) => member.semesterDues?.[semester.id] !== 'paid').length

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-ink-400">{monthLabel(mid)}</p>
        <h2 className="font-display font-extrabold text-2xl text-ink-900 dark:text-white">Welcome back 👋</h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label="전체 회원 수" value={`${members.length}명`} icon={Users} tone="blue" />
        <StatCard label="이번 학기 활동 인원 수" value={`${activeMembers.length}명`} icon={CheckCircle2} tone="green" />
        <StatCard label="회비 미납 인원 수" value={`${pendingMemberCount}명 / ${members.length}명`} icon={ClipboardList} tone="amber" sub={semester.label} />
      </div>

      <ClubBoard author={author} />

      <div>
        <h3 className="font-display font-bold text-ink-900 dark:text-white mb-3">Quick Actions</h3>
        <div className="grid grid-cols-3 gap-3">
          <QuickAction icon={MapPin} label="장소 예약" disabled tone="blue" />
          <QuickAction icon={UserCheck} label="출석 체크" onClick={() => setAttendanceOpen(true)} tone="amber" />
          <QuickAction icon={CalendarPlus} label="일정 추가" disabled tone="rose" />
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-bold text-ink-900 dark:text-white">Recent Activity</h3>
          <button onClick={() => navigate('/reports')} className="text-xs font-semibold text-blue-600 flex items-center gap-1">
            View all <ArrowRight size={13} />
          </button>
        </div>
        {activity.length === 0 ? (
          <p className="text-sm text-ink-400 py-6 text-center">No activity yet — start by adding a member or payment.</p>
        ) : (
          <ul className="divide-y divide-cloud-100 dark:divide-white/5">
            {activity.slice(0, 6).map((a) => (
              <li key={a.id} className="py-3 flex items-center justify-between gap-3">
                <span className="text-sm text-ink-900 dark:text-cloud-100">{a.text}</span>
                <span className="text-xs text-ink-400 shrink-0">{formatDate(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {attendanceOpen && (
        <AttendanceDialog
          members={activeMembers}
          onClose={() => setAttendanceOpen(false)}
          onSaved={() => {
            setAttendanceOpen(false)
            pushToast('출석 기록을 저장했습니다.')
          }}
        />
      )}
    </div>
  )
}

function QuickAction({ icon: Icon, label, onClick, tone, disabled }) {
  const tones = { blue: 'from-blue-600 to-blue-500', amber: 'from-amber-500 to-amber-400', rose: 'from-rose-500 to-rose-400' }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="card flex flex-col items-center gap-2 enabled:active:scale-95 transition-transform disabled:opacity-60">
      <div className={`h-11 w-11 rounded-2xl bg-gradient-to-br ${tones[tone]} text-white grid place-items-center shadow-sm`}>
        <Icon size={20} />
      </div>
      <span className="text-xs font-semibold text-ink-900 dark:text-white text-center leading-tight">{label}</span>
    </button>
  )
}
