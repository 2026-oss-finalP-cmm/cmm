import { useEffect, useMemo } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import useClubs from '../hooks/useClubs'
import RecruitBadge from '../components/RecruitBadge'
import { clubRole, managementPath } from '../features/management/clubAccess'

// /my : 동아리 관리 - 내가 속한 동아리 확인 (R6)
// 소속이 없으면 /guide(동아리 안내)로 이동
export default function MyClubs() {
  const { user, hasClubs, refreshUser } = useAuth()
  const { clubs, loading, error, reload } = useClubs()

  // 회장이 부원 등록을 바꿨을 수 있으므로 들어올 때 내 정보를 다시 받아온다
  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  // 전체 동아리 중 내 clubIds에 들어 있는 것만 (id 타입이 섞일 수 있어 String 비교)
  const myClubs = useMemo(
    () => clubs.filter((c) => (user?.clubIds || []).includes(String(c.id))),
    [clubs, user]
  )

  // 내 동아리 소식 모아서 최신순: 동아리별 posts를 한 배열로 펼치고(flatMap) 동아리 이름을 붙인 뒤
  // 날짜(YYYY-MM-DD 문자열이라 문자열 비교로 정렬 가능) 내림차순, 최근 10개만
  const feed = useMemo(
    () => myClubs
      .flatMap((c) => (c.posts || []).map((p) => ({ ...p, clubName: c.name })))
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 10),
    [myClubs]
  )

  // 훅을 모두 부른 다음에 분기해야 한다(React 훅 규칙). 소속이 없으면 동아리 안내로
  if (!hasClubs) return <Navigate to="/guide" replace />

  return (
    <div>
      <div className="border-l-4 border-hgu-blue pl-3">
      <h2 className="text-xl font-bold text-hgu-navy">동아리 관리</h2>
      <p className="text-sm text-gray-500 mt-1">
        {user.name}님({user.studentId})이 속한 동아리 {user.clubIds.length}개
      </p>
      </div>

      {loading ? (
        <p className="py-16 text-center text-gray-400">불러오는 중...</p>
      ) : error ? (
        <div className="py-16 text-center">
          <p className="text-red-600">정보를 불러오지 못했습니다. ({error})</p>
          <button onClick={reload} className="mt-3 border border-gray-300 rounded-md px-4 py-1.5 text-sm bg-white">다시 시도</button>
        </div>
      ) : (
        <>
          <div className="mt-5 bg-white border border-gray-200 rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-hgu-navy text-white">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">동아리</th>
                  <th className="px-4 py-2.5 text-left font-medium">내 역할</th>
                  <th className="px-4 py-2.5 text-left font-medium hidden sm:table-cell">모임</th>
                  <th className="px-4 py-2.5 text-left font-medium">모집</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {myClubs.map((club) => (
                  <tr key={club.id} className="border-t border-gray-100">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{club.name}</p>
                      <p className="text-xs text-gray-500">{club.category} | {club.type}</p>
                    </td>
                    <td className="px-4 py-3"><span className={`text-xs rounded px-1.5 py-0.5 text-white ${clubRole(user, club.id) === 'president' ? 'bg-hgu-gold' : 'bg-hgu-blue'}`}>{clubRole(user, club.id) === 'president' ? '회장' : '부원'}</span></td>
                    <td className="px-4 py-3 text-gray-600 hidden sm:table-cell">{club.place}<br />{club.meetingTime}</td>
                    <td className="px-4 py-3"><RecruitBadge club={club} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link to={`/clubs/${club.id}`} className="text-hgu-blue underline">동아리 페이지</Link>
                      <Link to={managementPath(club.id)} className="ml-3 text-hgu-blue underline">관리 창</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-8 font-semibold text-hgu-navy border-l-4 border-hgu-gold pl-2">내 동아리 새 소식</h3>
          <div className="mt-2 bg-white border border-gray-200 rounded-lg">
            {feed.length === 0 ? (
              <p className="p-4 text-sm text-gray-400">아직 올라온 소식이 없습니다.</p>
            ) : (
              <ul className="text-sm">
                {feed.map((p) => (
                  <li key={p.id} className="border-t border-gray-100 first:border-t-0">
                    <Link to={`/clubs/${p.clubId}`} className="flex gap-3 px-4 py-2.5 hover:bg-gray-50">
                      <span className="text-gray-400 w-24 shrink-0">{p.date}</span>
                      <span className="text-hgu-blue w-36 shrink-0 truncate">[{p.clubName}]</span>
                      <span className="flex-1 truncate">{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
