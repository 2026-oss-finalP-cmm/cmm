import { useEffect } from 'react'
import { HashRouter, Navigate, Routes, Route, useNavigate } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import ErrorBoundary from './components/ErrorBoundary'
import Dashboard from './pages/Dashboard'
import Members from './pages/Members'
import MemberProfile from './pages/MemberProfile'
import SemesterDues from './pages/SemesterDues'
import ClubSchedule from './pages/ClubSchedule'
import Fines from './pages/Fines'
import ClubBoard from './features/board/ClubBoard'
import Settings from './pages/Settings'
import ClubPromotion from './pages/ClubPromotion'
import AttendanceLog from './pages/AttendanceLog'
import ClubNews from './pages/ClubNews'
// 학생 화면 (A 담당: 전체 동아리, 동아리 페이지, 로그인/회원가입, 동아리 안내, 내 동아리)
import PlatformLayout from './components/PlatformLayout'
import Home from './pages/Home'
import ClubDetail from './pages/ClubDetail'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Guide from './pages/Guide'
import MyClubs from './pages/MyClubs'
import RequireAuth from './features/auth/RequireAuth'
import { AuthProvider, useAuth } from './context/AuthContext'
import ManagementRoute, { AccessDenied, PresidentRoute } from './features/management/ManagementRoute'

const legacyManagementPaths = ['admin', 'months', 'members', 'members/:id', 'payments', 'fines', 'attendance', 'promotion', 'board', 'expenses', 'settings']

function Logout() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    logout()
    navigate('/', { replace: true })
  }, [logout, navigate])

  return null
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <HashRouter>
            <Routes>
              <Route element={<PlatformLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/clubs/:id" element={<ClubDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/guide" element={<Guide />} />
                <Route path="/my" element={<RequireAuth><MyClubs /></RequireAuth>} />
              </Route>
              <Route path="/admin/:clubId" element={<ManagementRoute />}>
                <Route index element={<Dashboard />} />
                <Route path="months" element={<ClubSchedule />} />
                <Route path="members" element={<Members />} />
                <Route path="members/:id" element={<MemberProfile />} />
                <Route path="promotion" element={<ClubPromotion />} />
                <Route path="board" element={<ClubBoard />} />
                <Route path="expenses" element={<Navigate to="../board" replace />} />
                <Route path="settings" element={<Settings />} />
                <Route element={<PresidentRoute />}>
                  <Route path="payments" element={<SemesterDues />} />
                  <Route path="fines" element={<Fines />} />
                  <Route path="attendance" element={<AttendanceLog />} />
                  {/* 활동 소식: 학생 화면 동아리 페이지에 나오는 소식을 회장이 관리 */}
                  <Route path="news" element={<ClubNews />} />
                </Route>
              </Route>
              {legacyManagementPaths.map((path) => (
                <Route key={path} path={path} element={<Navigate to={path === 'admin' ? '/my' : '/access-denied'} replace />} />
              ))}
              <Route path="/logout" element={<Logout />} />
              <Route path="/access-denied" element={<AccessDenied />} />
            </Routes>
          </HashRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
