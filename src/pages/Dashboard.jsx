import { useState } from 'react'
import { Users, CalendarPlus, UserCheck, MapPin, ClipboardList, CheckCircle2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import StatCard from '../components/StatCard'
import Skeleton from '../components/Skeleton'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { dateKey, occursOn } from '../features/schedule/scheduleDates'
import useDashboardSchedule from '../features/schedule/useDashboardSchedule'
import { dashboardGreeting } from '../features/schedule/dashboardGreeting'
import ClubBoard from '../features/board/ClubBoard'
import AttendanceDialog from '../features/attendance/AttendanceDialog'
import UpcomingSchedule from '../features/schedule/UpcomingSchedule'

export default function Dashboard() {
  const { loading, members, schedule, pushToast, isPresident } = useData()
  const [attendanceOpen, setAttendanceOpen] = useState(false)
  const [scheduleDate, setScheduleDate] = useState(null)
  const calendar = useDashboardSchedule()
  const [greetingSeed] = useState(() => Math.random())
  const statColumns = isPresident ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'

  if (loading) {
    return (
      <div className={`grid gap-3 ${statColumns}`}>
        {Array.from({ length: isPresident ? 3 : 2 }, (_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
    )
  }

  const today = dateKey(calendar.now)
  const hasTodayEvent = calendar.events.some((event) => occursOn(event, today, calendar.now.getDay()))
  const greeting = dashboardGreeting(calendar.now.getHours(), greetingSeed)
  const semester = schedule.current
  const activeMembers = members.filter((member) => member.status === 'active')
  const totalMemberCount = activeMembers.length + members.filter((member) => member.status === 'inactive').length
  const pendingMemberCount = activeMembers.filter((member) => member.semesterDues?.[semester.id] !== 'paid').length

  return (
    <div className="space-y-6">
      <div>
        <time dateTime={today} className="text-sm text-ink-400">{format(calendar.now, "yyyy'년' M'월' d'일'")}</time>
        <h2 className="font-display text-2xl font-extrabold text-ink-900 dark:text-white">
          {hasTodayEvent
            ? <Link to="months" className="hover:underline">오늘 일정이 있어요! 켈린더를 확인하세요</Link>
            : !calendar.loading && !calendar.loadError && greeting}
        </h2>
      </div>

      <div className={`grid gap-3 ${statColumns}`}>
        <StatCard label="전체 회원 수" value={`${totalMemberCount}명`} icon={Users} tone="blue" />
        <StatCard label="이번 학기 활동 인원 수" value={`${activeMembers.length}명`} icon={CheckCircle2} tone="green" to="members" />
        {isPresident && <StatCard label="회비 미납 인원 수" value={`${pendingMemberCount}명 / ${totalMemberCount}명`} icon={ClipboardList} tone="amber" sub={semester.label} to="payments" />}
      </div>

      <ClubBoard />

      <div>
        <h3 className="font-display font-bold text-ink-900 dark:text-white mb-3">Quick Actions</h3>
        <div className={`grid gap-3 ${isPresident ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <QuickAction icon={MapPin} label="장소 예약" disabled tone="blue" />
          {isPresident && <QuickAction icon={UserCheck} label="정모 시간!" onClick={() => setAttendanceOpen(true)} tone="amber" />}
          <QuickAction icon={CalendarPlus} label="일정 추가" onClick={() => setScheduleDate(today)} tone="rose" />
        </div>
      </div>

      <UpcomingSchedule schedule={calendar} editorDate={scheduleDate} onClose={() => setScheduleDate(null)} />

      {isPresident && attendanceOpen && (
        <AttendanceDialog
          members={members}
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
