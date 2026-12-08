import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

// 로그인(과 역할)이 필요한 화면을 감쌉니다.
// - 로그인 안 함 → /login 으로 보내고, 로그인 후 원래 화면으로 돌아오게 from 을 넘김
// - role="admin" 인데 학생 계정 → 첫 화면으로
export default function RequireAuth({ role, children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) {
    return <Navigate to="/" replace state={{ notice: '동아리 회장만 들어갈 수 있는 화면입니다.' }} />
  }
  return children ?? <Outlet />
}
