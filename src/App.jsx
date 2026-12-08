import { useEffect, useState } from 'react'
import { HashRouter, Navigate, Routes, Route } from 'react-router-dom'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { DataProvider, useData } from './context/DataContext'
import { ThemeProvider } from './context/ThemeContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Members from './pages/Members'
import MemberProfile from './pages/MemberProfile'
import SemesterDues from './pages/SemesterDues'
import ClubSchedule from './pages/ClubSchedule'
import Fines from './pages/Fines'
import ClubBoard from './features/board/ClubBoard'
import { loadBoardSession, usesBoardApi } from './features/board/boardRepository'
import Reports from './pages/Reports'
import LastMonthBalance from './pages/LastMonthBalance'
import Statistics from './pages/Statistics'
import Settings from './pages/Settings'
import BackupRestore from './pages/BackupRestore'
import Help from './pages/Help'
import ClubPromotion from './pages/ClubPromotion'
// 학생 화면 (A 담당: 전체 동아리, 동아리 페이지, 로그인/회원가입, 동아리 안내, 내 동아리)
import PlatformLayout from './components/PlatformLayout'
import Home from './pages/Home'
import ClubDetail from './pages/ClubDetail'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Guide from './pages/Guide'
import MyClubs from './pages/MyClubs'
import RequireAuth from './features/auth/RequireAuth'
import { AuthProvider } from './context/AuthContext'

function AppRoutes({ session }) {
  const { loading, loadError, members } = useData()
  const [boardSession, setBoardSession] = useState(null)

  useEffect(() => {
    if (session || !usesBoardApi) return
    let cancelled = false
    loadBoardSession().then((value) => {
      if (!cancelled) setBoardSession(value)
    }).catch(() => {
      if (!cancelled) setBoardSession(null)
    })
    return () => { cancelled = true }
  }, [session])

  const currentSession = session ?? boardSession
  const membership = currentSession?.membership
  const author = membership?.memberId && membership.memberName
    ? { id: membership.memberId, name: membership.memberName }
    : members.find((member) => member.id === membership?.memberId)

  if (loadError) {
    return (
      <div className="min-h-screen grid place-items-center app-shell px-6">
        <div className="card max-w-sm w-full text-center">
          <div className="h-12 w-12 rounded-2xl bg-rose-500/10 grid place-items-center mx-auto mb-3">
            <AlertTriangle size={24} className="text-rose-500" />
          </div>
          <h2 className="font-display font-bold text-lg text-ink-900 dark:text-white">Couldn't load your data</h2>
          <p className="text-sm text-ink-400 mt-1.5">
            Your club data is stored safely on this device. Reloading the page usually fixes this.
          </p>
          <button onClick={() => window.location.reload()} className="btn-primary w-full mt-5 flex items-center justify-center gap-2">
            <RefreshCw size={16} /> Reload App
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center app-shell">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-blue-600 grid place-items-center animate-pulse">
            <span className="text-white font-display font-extrabold text-lg">HAC</span>
          </div>
          <p className="text-sm text-ink-400">Loading your club data...</p>
        </div>
      </div>
    )
  }
  return (
    <Routes>
      {/* 학생 화면: PlatformLayout(상단 메뉴) 아래. 첫 화면 "/"는 전체 동아리 목록 */}
      <Route element={<PlatformLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/clubs/:id" element={<ClubDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/guide" element={<Guide />} />
        {/* /my 는 로그인해야 볼 수 있다: RequireAuth가 user 없으면 /login 으로 보냄 */}
        <Route path="/my" element={<RequireAuth><MyClubs /></RequireAuth>} />
      </Route>
      {/* 동아리 관리 창(B 담당): 기존 Layout(사이드바) 아래. 대시보드는 "/" 대신 "/admin" */}
      <Route element={<Layout session={currentSession} member={author} />}>
        <Route path="/admin" element={<Dashboard author={author} />} />
        <Route path="/months" element={<ClubSchedule />} />
        <Route path="/members" element={<Members />} />
        <Route path="/members/:id" element={<MemberProfile />} />
        <Route path="/payments" element={<SemesterDues />} />
        <Route path="/fines" element={<Fines />} />
        <Route path="/promotion" element={<ClubPromotion />} />
        <Route path="/board" element={<ClubBoard author={author} />} />
        <Route path="/expenses" element={<Navigate to="/board" replace />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/last-month-balance" element={<LastMonthBalance />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/backup" element={<BackupRestore />} />
        <Route path="/help" element={<Help />} />
      </Route>
    </Routes>
  )
}

export default function App({ session = null }) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <DataProvider>
          {/* AuthProvider가 HashRouter 바깥에 있어야 로그인 정보가 모든 화면에서 유지된다 */}
          <AuthProvider>
            <HashRouter>
              <AppRoutes session={session} />
            </HashRouter>
          </AuthProvider>
        </DataProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
