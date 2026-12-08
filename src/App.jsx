import { HashRouter, Routes, Route } from 'react-router-dom'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { DataProvider, useData } from './context/DataContext'
import { ThemeProvider } from './context/ThemeContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import PlatformLayout from './components/PlatformLayout'
import Home from './pages/Home'
import ClubDetail from './pages/ClubDetail'
import Login from './pages/Login'
import MyClubs from './pages/MyClubs'
import Signup from './pages/Signup'
import Guide from './pages/Guide'
import RequireAuth from './features/auth/RequireAuth'
import { AuthProvider } from './context/AuthContext'
import Dashboard from './pages/Dashboard'
import Members from './pages/Members'
import MemberProfile from './pages/MemberProfile'
import MonthlyPayments from './pages/MonthlyPayments'
import MonthlyRecords from './pages/MonthlyRecords'
import Fines from './pages/Fines'
import Expenses from './pages/Expenses'
import Reports from './pages/Reports'
import LastMonthBalance from './pages/LastMonthBalance'
import Statistics from './pages/Statistics'
import Settings from './pages/Settings'
import BackupRestore from './pages/BackupRestore'
import Help from './pages/Help'

// 라우트 구조
// - PlatformLayout(상단 메뉴 + 푸터) 아래: 학생 화면(A 담당). / , /clubs/:id , /login , /signup , /guide , /my
// - Layout(기존 사이드바) 아래: 원래 회비 관리 화면(B 담당). /admin 등은 손대지 않고 그대로 둔다
// HashRouter라서 주소가 /#/clubs/3 처럼 바뀌고, Vercel에서 새로고침해도 404가 나지 않는다
function AppRoutes() {
  // DataContext(IndexedDB) 로딩이 끝나야 기존 회비 화면이 정상 동작하므로 먼저 기다린다
  const { loading, loadError } = useData()

  if (loadError) {
    return (
      <div className="min-h-screen grid place-items-center app-shell px-6">
        <div className="card max-w-sm w-full text-center">
          <div className="h-12 w-12 rounded-2xl bg-rose-500/10 grid place-items-center mx-auto mb-3">
            <AlertTriangle size={24} className="text-rose-500" />
          </div>
          <h2 className="font-display font-bold text-lg text-ink-900 dark:text-white">데이터를 불러오지 못했어요</h2>
          <p className="text-sm text-ink-400 mt-1.5">
            동아리 데이터는 이 기기에 안전하게 저장돼 있어요. 새로고침하면 대부분 해결됩니다.
          </p>
          <button onClick={() => window.location.reload()} className="btn-primary w-full mt-5 flex items-center justify-center gap-2">
            <RefreshCw size={16} /> 새로고침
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
            <span className="text-white font-display font-extrabold text-lg">MT</span>
          </div>
          <p className="text-sm text-ink-400">동아리 데이터를 불러오는 중...</p>
        </div>
      </div>
    )
  }
  return (
    <Routes>
      {/* 학생용 첫 화면: 전체 동아리 목록 */}
      <Route element={<PlatformLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/clubs/:id" element={<ClubDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/guide" element={<Guide />} />
        {/* /my 는 로그인해야 볼 수 있다: RequireAuth가 user 없으면 /login 으로 보냄 */}
        <Route path="/my" element={<RequireAuth><MyClubs /></RequireAuth>} />
      </Route>
      {/* 기존 회비 관리 화면 (동아리 관리) */}
      <Route element={<Layout />}>
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/months" element={<MonthlyRecords />} />
        <Route path="/members" element={<Members />} />
        <Route path="/members/:id" element={<MemberProfile />} />
        <Route path="/payments" element={<MonthlyPayments />} />
        <Route path="/fines" element={<Fines />} />
        <Route path="/expenses" element={<Expenses />} />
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

// Provider 순서: AuthProvider가 HashRouter 바깥에 있어야
// 로그인 정보(user)가 페이지를 옮겨 다녀도 유지되고, 모든 화면에서 useAuth()를 쓸 수 있다
export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <DataProvider>
          <AuthProvider>
            <HashRouter>
              <AppRoutes />
            </HashRouter>
          </AuthProvider>
        </DataProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
