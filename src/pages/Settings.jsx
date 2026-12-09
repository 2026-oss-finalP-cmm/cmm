import { Moon, Sun, Info, ShieldCheck } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function Settings() {
  const { dark, toggle } = useTheme()
  const today = new Date().toLocaleDateString('ko-KR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="space-y-4 max-w-lg">
      <div className="card flex items-center justify-between">
        <div>
          <p className="font-semibold text-sm text-ink-900 dark:text-white">화면 모드</p>
          <p className="text-xs text-ink-400 mt-0.5">밝은 화면과 어두운 화면을 바꿉니다</p>
        </div>
        <button onClick={toggle} className="h-11 w-11 rounded-2xl bg-cloud-100 dark:bg-white/5 grid place-items-center">
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>

      <div className="card">
        <p className="font-semibold text-sm text-ink-900 dark:text-white">오늘</p>
        <p className="text-xs text-ink-400 mt-0.5">{today}</p>
      </div>

      <div className="card flex items-start gap-3">
        <ShieldCheck size={20} className="text-emerald-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-sm text-ink-900 dark:text-white">데이터 저장 위치</p>
          <p className="text-xs text-ink-400 mt-0.5">회비·벌금·출석 기록은 이 기기(IndexedDB)에만 저장됩니다. 동아리 정보, 활동 소식, 게시판, 일정, 부원 소속은 MockAPI에 저장돼 부원 모두가 봅니다.</p>
        </div>
      </div>

      <div className="card flex items-start gap-3">
        <Info size={20} className="text-blue-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-sm text-ink-900 dark:text-white">이 서비스</p>
          <p className="text-xs text-ink-400 mt-0.5">한동대 동아리 통합 관리 플랫폼. 오픈소스 Badminton-Club(HaiqaAshfaq)을 바탕으로 만들었습니다.</p>
        </div>
      </div>
    </div>
  )
}
