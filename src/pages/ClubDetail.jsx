import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getClub, getPosts } from '../api/mockapi'
import { getRecruitStatus, formatMD } from '../utils/recruit'
import RecruitBadge from '../components/RecruitBadge'
import WeatherCard from '../features/clubs/WeatherCard'
import { useAuth } from '../context/AuthContext'
import { clubColor } from '../utils/clubColor'
import { clubRole, managementPath } from '../features/management/clubAccess'

// /clubs/:id : 동아리 페이지
// 소개, 기본 정보, 모집 정보, 활동 소식, 활동 장소, 날씨(Open-Meteo)
export default function ClubDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [club, setClub] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // 주소의 :id가 바뀔 때마다(다른 동아리로 이동) 동아리 정보와 소식을 동시에 다시 불러온다
  // cancelled: 이전 동아리 요청이 늦게 끝나서 화면을 덮어쓰는 것을 막는 깃발
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([getClub(id), getPosts(id)])
      .then(([c, p]) => {
        if (cancelled) return
        setClub(c)
        setPosts(p)
      })
      .catch((err) => { if (!cancelled) setError(err.message || '동아리 정보를 불러오지 못했습니다') })
      .finally(() => { if (!cancelled) setLoading(false) })
    window.scrollTo(0, 0) // 목록에서 아래쪽 카드를 눌러 들어와도 페이지 맨 위부터 보이게
    return () => { cancelled = true }
  }, [id])

  if (loading) return <p className="py-20 text-center text-gray-400">불러오는 중...</p>
  if (error || !club) {
    return (
      <div className="py-20 text-center">
        <p className="text-gray-700">{error || '동아리를 찾을 수 없습니다.'}</p>
        <Link to="/" className="mt-3 inline-block text-hgu-blue underline">전체 동아리로 돌아가기</Link>
      </div>
    )
  }

  const status = getRecruitStatus(club) // 지원하기 버튼을 보여 줄지 결정 (open일 때만)
  const isMine = Boolean(clubRole(user, club.id))
  const color = clubColor(club.category)

  return (
    <div>
      <p className="text-sm text-gray-500">
        <Link to="/" className="hover:underline">전체 동아리</Link> &gt; {club.name}
      </p>

      {/* 동아리 이름 + 지원 */}
      <div className={`mt-3 bg-white border border-gray-200 border-t-4 ${color.border} rounded-md p-5 flex flex-col sm:flex-row sm:items-center gap-4`}>
        <div className="flex-1">
          <p className="text-sm"><b className={color.text}>{club.category}</b> <span className="text-gray-400">| {club.type}</span></p>
          <h2 className="text-2xl font-bold mt-0.5 text-hgu-black">
            {club.name}
            {isMine && <span className="ml-2 align-middle text-xs font-medium text-white bg-hgu-gold rounded px-1.5 py-0.5">내 동아리</span>}
          </h2>
          <p className="text-gray-600 mt-1">{club.intro}</p>
        </div>
        <div className="sm:text-right shrink-0">
          <RecruitBadge club={club} />
          <div className="mt-2">
            {isMine ? (
              <Link to={managementPath(club.id)}
                className="inline-block bg-hgu-blue hover:bg-hgu-blue-dark text-white text-sm font-semibold rounded-md px-5 py-2.5">
                관리 창 열기
              </Link>
            ) : status.state === 'open' && club.applyUrl ? (
              <a href={club.applyUrl} target="_blank" rel="noreferrer"
                className="inline-block bg-hgu-blue hover:bg-hgu-blue-dark text-white text-sm font-semibold rounded-md px-5 py-2.5">
                지원하기
              </a>
            ) : (
              <span className="inline-block bg-gray-100 text-gray-500 text-sm rounded-md px-5 py-2.5">
                {status.state === 'soon' ? `${formatMD(club.recruitStart)}부터 지원 가능`
                  : status.state === 'open' ? '지원 방법은 동아리에 문의' : '모집 기간 아님'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 grid md:grid-cols-3 gap-4 items-start">
        <div className="md:col-span-2 space-y-4">
          <Box title="동아리 소개">
            <p className="text-sm leading-6 text-gray-700 whitespace-pre-line">{club.description || club.intro}</p>
          </Box>

          <Box title={`활동 소식 (${posts.length})`}>
            {posts.length === 0 ? (
              <p className="text-sm text-gray-400">등록된 활동 소식이 없습니다.</p>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {posts.map((p) => (
                    <tr key={p.id} className="border-t border-gray-100 first:border-t-0 align-top">
                      <td className="py-2 pr-4 text-gray-400 whitespace-nowrap w-24">{p.date}</td>
                      <td className="py-2">
                        <p className="text-gray-900">{p.title}</p>
                        {p.content && <p className="text-gray-500 mt-0.5 whitespace-pre-line">{p.content}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Box>

          <Box title="활동 장소">
            <table className="w-full text-sm">
              <tbody>
                <Row label="장소" value={club.place} />
                <Row label="주소" value={club.address} />
              </tbody>
            </table>
          </Box>
        </div>

        <div className="space-y-4">
          <Box title="기본 정보">
            <table className="w-full text-sm">
              <tbody>
                <Row label="모임 장소" value={club.place} />
                <Row label="모임 시간" value={club.meetingTime} />
                <Row label="회비" value={club.fee} />
                {club.memberCount ? <Row label="부원 수" value={`${club.memberCount}명`} /> : null}
                <Row label="모집 기간" value={club.recruitStart ? `${formatMD(club.recruitStart)} ~ ${formatMD(club.recruitEnd)}` : '-'} />
                <Row label="분과" value={`${club.category}분과`} />
                <Row label="문의" value={club.contact} />
              </tbody>
            </table>
          </Box>
          <WeatherCard lat={club.lat} lng={club.lng} />
        </div>
      </div>
    </div>
  )
}

// 제목 줄(금색 왼쪽 선) + 흰 박스. 이 페이지의 모든 정보 칸이 같은 모양을 쓴다
function Box({ title, children }) {
  return (
    <section className="bg-white border border-gray-200 rounded-md">
      <h3 className="px-4 py-2.5 border-b border-hgu-gray bg-[#f8f7f5] font-semibold text-sm text-hgu-navy border-l-4 border-l-hgu-gold rounded-tl-md">{title}</h3>
      <div className="p-4">{children}</div>
    </section>
  )
}

// 기본 정보 표의 한 줄. 값이 비어 있으면 '-'
function Row({ label, value }) {
  return (
    <tr className="border-t border-gray-100 first:border-t-0">
      <th className="py-2 pr-3 text-left font-normal text-gray-500 whitespace-nowrap w-20">{label}</th>
      <td className="py-2 text-gray-900">{value || '-'}</td>
    </tr>
  )
}
