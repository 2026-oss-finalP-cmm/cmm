import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useParams } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { getClub, getClubRoster } from '../../api/mockapi'
import { useAuth } from '../../context/AuthContext'
import { DataProvider, useData } from '../../context/DataContext'
import Layout from '../../components/Layout'
import EmptyState from '../../components/EmptyState'
import { clubRole } from './clubAccess'

export function AccessDenied() {
  const { user } = useAuth()
  return (
    <div className="min-h-screen grid place-items-center app-shell px-4">
      <EmptyState icon={AlertTriangle} title="접근 권한이 없습니다"
        message="이 페이지에 접근할 수 있는 계정으로 이용해 주세요."
        action={<Link className="btn-primary px-5" to={user ? '/my' : '/login'}>{user ? '내 동아리' : '로그인'}</Link>} />
    </div>
  )
}

export function PresidentRoute() {
  const { isPresident } = useData()
  return isPresident ? <Outlet /> : <Navigate to="/access-denied" replace />
}

export default function ManagementRoute() {
  const { clubId } = useParams()
  const { user } = useAuth()
  if (!clubRole(user, clubId)) return <Navigate to="/access-denied" replace />
  return <ClubWorkspace key={JSON.stringify([user.id, clubId])} clubId={clubId} accountId={String(user.id)} />
}

function ClubWorkspace({ clubId, accountId }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([getClub(clubId), getClubRoster(clubId)]).then(([club, roster]) => {
      if (!cancelled) setData({ club, roster })
    }).catch(() => {
      if (!cancelled) setFailed(true)
    })
    return () => { cancelled = true }
  }, [clubId, attempt])

  if (failed) {
    return (
      <div className="min-h-screen grid place-items-center app-shell px-4">
        <EmptyState title="동아리 정보를 불러오지 못했습니다"
          action={<button className="btn-primary px-5" onClick={() => { setFailed(false); setAttempt((n) => n + 1) }}>다시 시도</button>} />
      </div>
    )
  }
  if (!data) return <Loading />
  const account = data.roster.find(({ id }) => id === accountId)
  if (!account) return <Navigate to="/access-denied" replace />

  return (
    <DataProvider club={data.club} roster={data.roster} account={account}>
      <WorkspaceLayout />
    </DataProvider>
  )
}

function Loading() {
  return <p className="min-h-screen grid place-items-center app-shell" role="status">동아리 정보를 불러오는 중…</p>
}

function WorkspaceLayout() {
  const { loading, loadError } = useData()
  if (loadError) {
    return (
      <div className="min-h-screen grid place-items-center app-shell px-4">
        <EmptyState title="관리 데이터를 불러오지 못했습니다"
          action={<button className="btn-primary px-5" onClick={() => window.location.reload()}>다시 시도</button>} />
      </div>
    )
  }
  return loading ? <Loading /> : <Layout />
}
