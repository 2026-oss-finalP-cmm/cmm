import { Menu, Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useData } from '../context/DataContext'
import { Link, useNavigate } from 'react-router-dom'
import { Brand } from './Sidebar'
import { managementPath } from '../features/management/clubAccess'

export default function Topbar({ onMenu, title }) {
  const { dark, toggle } = useTheme()
  const { saveStatus, ownMember, clubId } = useData()
  const navigate = useNavigate()
  const base = managementPath(clubId)

  function signOut() {
    navigate('/logout', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 bg-cloud-50 dark:bg-navy-950 border-b border-cloud-200 dark:border-white/5">
      <div className="flex flex-wrap items-center gap-x-3 px-4 lg:px-6 min-h-16">
        <button onClick={onMenu} aria-label="메뉴 열기" className="lg:hidden p-2 -ml-2 rounded-full hover:bg-cloud-100 dark:hover:bg-white/10">
          <Menu size={22} />
        </button>
        <div className="min-w-0 lg:w-[calc(16rem-1.5rem)] lg:shrink-0">
          <Brand />
        </div>
        <h1 className="sr-only">{title}</h1>

        <nav aria-label="동아리 메뉴" className="order-last flex basis-full items-center gap-4 pb-2 text-sm font-medium md:order-none md:basis-auto md:pb-0">
          <Link to="/my" className="text-blue-600 dark:text-blue-400 hover:underline">
            내 동아리
          </Link>
          <Link to="/" className="text-ink-500 hover:underline">타 동아리 둘러보기</Link>
        </nav>

        <div className="ml-auto flex min-h-16 items-center gap-2">
          {ownMember && (
            <Link to={`${base}/members/${encodeURIComponent(ownMember.id)}`} className="shrink-0 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              내 프로필
            </Link>
          )}
          <button type="button" onClick={signOut} className="shrink-0 text-xs font-medium text-ink-600 dark:text-cloud-200 hover:underline">
            로그아웃
          </button>
          <div className={`hidden sm:flex lg:hidden xl:flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full ${saveStatus === 'saving' ? 'bg-amber-500/10 text-amber-600' : 'bg-emerald-500/10 text-emerald-600'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${saveStatus === 'saving' ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            {saveStatus === 'saving' ? '저장 중' : '저장 완료'}
          </div>
          <button onClick={toggle} aria-label={dark ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기"} className="p-2.5 rounded-full hover:bg-cloud-100 dark:hover:bg-white/10 text-ink-600 dark:text-cloud-200">
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}
