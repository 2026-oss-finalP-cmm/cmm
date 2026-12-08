import { Menu, Moon, Sun, Search } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useData } from '../context/DataContext'
import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Brand } from './Sidebar'

export default function Topbar({ onMenu, title, session, member }) {
  const { dark, toggle } = useTheme()
  const { saveStatus } = useData()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchButton = useRef(null)
  const searchInput = useRef(null)
  const membership = session?.membership
  const isPresident = membership?.role === 'president'

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus()
  }, [searchOpen])

  function onSearch(e) {
    e.preventDefault()
    if (!q.trim()) return
    setSearchOpen(false)
    searchButton.current?.focus()
    navigate(`/reports?search=${encodeURIComponent(q.trim())}`)
  }

  return (
    <header className="sticky top-0 z-30 bg-cloud-50 dark:bg-navy-950 border-b border-cloud-200 dark:border-white/5">
      <div className="flex flex-wrap items-center gap-x-3 px-4 lg:px-6 min-h-16">
        <button onClick={onMenu} aria-label="메뉴 열기" className="lg:hidden p-2 -ml-2 rounded-full hover:bg-cloud-100 dark:hover:bg-white/10">
          <Menu size={22} />
        </button>
        <div className="min-w-0 lg:w-[calc(16rem-1.5rem)] lg:shrink-0">
          <Brand member={member} />
        </div>
        <h1 className="sr-only">{title}</h1>

        <nav aria-label="동아리 메뉴" className="order-last flex basis-full items-center gap-4 pb-2 text-sm font-medium md:order-none md:basis-auto md:pb-0">
          <Link to="/admin" title={membership?.clubName} className="text-blue-600 dark:text-blue-400 hover:underline">
            내 동아리
          </Link>
          <button type="button" disabled title="준비 중" className="text-ink-400">
            타 동아리 둘러보기
          </button>
        </nav>

        <div className="ml-auto flex min-h-16 items-center gap-2">
          {!session && (
            <button type="button" disabled className="shrink-0 text-xs font-medium text-ink-400">
              로그인이 필요합니다
            </button>
          )}
          {session && !membership && (
            <button type="button" disabled className="shrink-0 text-xs font-medium text-ink-400">
              동아리 가입 준비 중
            </button>
          )}
          {membership && (
            <Link to={`/members/${encodeURIComponent(membership.memberId)}`} className="shrink-0 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              내 프로필
            </Link>
          )}
          {isPresident && (
            <Link to="/settings" className="shrink-0 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              동아리 관리
            </Link>
          )}
          <div
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !searchOpen) return
              setSearchOpen(false)
              searchButton.current?.focus()
            }}
          >
            <button
              ref={searchButton}
              type="button"
              aria-label="동아리 내 검색"
              aria-expanded={searchOpen}
              aria-controls={searchOpen ? 'topbar-search' : undefined}
              onClick={() => setSearchOpen(!searchOpen)}
              className="rounded-full p-2.5 text-ink-600 hover:bg-cloud-100 dark:text-cloud-200 dark:hover:bg-white/10"
            >
              <Search size={19} />
            </button>
            {searchOpen && (
              <form id="topbar-search" role="search" onSubmit={onSearch} className="absolute right-0 top-full z-10 mt-2 flex w-52 items-center gap-2 rounded-xl border border-cloud-200 bg-cloud-50 px-3 py-2 shadow-lg dark:border-white/10 dark:bg-navy-950">
                <input
                  ref={searchInput}
                  type="search"
                  value={q}
                  onChange={(event) => setQ(event.target.value)}
                  aria-label="동아리 내 검색어"
                  placeholder="동아리 내 검색"
                  className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-ink-400"
                />
                <button type="submit" aria-label="검색 실행" className="rounded p-1 text-ink-400 hover:text-blue-600">
                  <Search size={16} />
                </button>
              </form>
            )}
          </div>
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
