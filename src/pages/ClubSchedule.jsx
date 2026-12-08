import { CalendarDays } from 'lucide-react'
import EmptyState from '../components/EmptyState'

export default function ClubSchedule() {
  // 달력을 연결하기 전에는 안내만 보여 줍니다.
  return (
    <section className="card" aria-label="동아리 일정">
      <EmptyState
        icon={CalendarDays}
        title="동아리 일정 준비 중"
        message="Google 캘린더를 연결해 동아리 내부 일정을 확인하고 관리할 수 있도록 준비하고 있어요."
      />
    </section>
  )
}
