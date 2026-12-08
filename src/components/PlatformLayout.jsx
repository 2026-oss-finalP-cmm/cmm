import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// 학생 화면 공통 틀 (상단 메뉴 + 본문 + 하단)
// 기존 회비 관리 화면(Layout)은 /admin 에서 그대로 사용

function UserArea() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [loggingOut, setLoggingOut] = useState(false)

  // 로그아웃: 먼저 첫 화면으로 이동한 다음 로그인 정보를 지운다
  // (먼저 지우면 /my 의 로그인 체크 때문에 /login 으로 가 버림)
  function onLogout() {
    setLoggingOut(true)
    navigate('/')
  }
  useEffect(() => {
    if (loggingOut && pathname === '/') {
      logout()
      setLoggingOut(false)
    }
  }, [loggingOut, pathname, logout])

  if (!user) {
    return (
      <div className="flex items-center gap-3 text-sm whitespace-nowrap">
        <Link to="/login" className="text-white/80 hover:text-white">로그인</Link>
        <Link to="/signup" className="hidden sm:inline bg-hgu-gold hover:brightness-110 text-white rounded px-3 py-1.5">회원가입</Link>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-3 text-sm whitespace-nowrap">
      <span className="hidden md:inline text-white">
        {user.name}님 <span className="text-white/60">({user.studentId})</span>
      </span>
      <button onClick={onLogout} className="border border-white/40 text-white/90 hover:bg-white/10 rounded px-2.5 py-1">로그아웃</button>
    </div>
  )
}

export default function PlatformLayout() {
  const { hasClubs } = useAuth()

  // 소속 동아리가 있으면 "동아리 관리", 없거나 비로그인이면 "동아리 안내"
  // 관리 창(/admin, 팀원 B의 게시판·출석·회비 화면)은 회장뿐 아니라 부원도 들어갈 수 있게
  // 동아리에 소속된 계정(hasClubs)이면 모두 메뉴에 보여 준다
  const menu = [
    { to: '/', label: '전체 동아리', end: true },
    hasClubs ? { to: '/my', label: '동아리 관리' } : { to: '/guide', label: '동아리 안내' },
    ...(hasClubs ? [{ to: '/admin', label: '관리 창' }] : []),
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f3f1] text-hgu-black">
      <header className="bg-hgu-navy border-b-4 border-hgu-gold">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-4 sm:gap-6">
          <Link to="/" className="font-bold text-base sm:text-lg text-white whitespace-nowrap">동아리 통합 관리</Link>
          <nav className="flex items-center gap-3 sm:gap-4 text-sm overflow-x-auto no-scrollbar">
            {menu.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end} // '/'는 모든 주소의 앞부분이라 end를 줘야 정확히 '/'일 때만 활성 표시
                className={({ isActive }) =>
                  `py-4 whitespace-nowrap border-b-2 ${
                    isActive ? 'border-hgu-gold text-white font-semibold' : 'border-transparent text-white/70 hover:text-white'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto shrink-0">
            <UserArea />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6">
        {/* App.jsx에서 이 레이아웃 아래에 둔 페이지(Home, ClubDetail 등)가 여기 그려진다 */}
        <Outlet />
      </main>

      <footer className="bg-hgu-black py-5 text-center text-xs text-hgu-gray">
        2026-2 오픈소스스튜디오 팀 프로젝트 (Badminton-Club 기반)
      </footer>
    </div>
  )
}
