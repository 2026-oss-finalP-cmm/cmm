import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ClubCard from '../components/ClubCard'
import { CATEGORIES } from '../data/sampleClubs'
import useClubs from '../hooks/useClubs'
import { isUsingSample } from '../api/mockapi'
import { useAuth } from '../context/AuthContext'
import { getRecruitStatus } from '../utils/recruit'
import { clubColor } from '../utils/clubColor'

// 첫 화면(/): 전체 동아리 목록
// 검색어 / 분과 / 모집중 필터로 좁히고, 카드를 누르면 동아리 페이지로 이동
export default function Home() {
  const { clubs, loading, error, reload } = useClubs()
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('전체')
  // 필터 state 3개(검색어, 분과, 모집중만)가 바뀔 때마다 아래 useMemo가 목록을 다시 계산한다
  const [openOnly, setOpenOnly] = useState(searchParams.get('open') === '1') // /?open=1 이면 모집중만

  // 로그인한 사용자의 소속 동아리 id를 Set으로 만들어 카드마다 '내 동아리'인지 빠르게 확인
  const myIds = useMemo(() => new Set(user?.clubIds || []), [user])
  const myClubs = clubs.filter((c) => myIds.has(String(c.id)))
  // 상단 숫자 박스(전체 / 모집중 / 모집 예정)
  const counts = {
    total: clubs.length,
    open: clubs.filter((c) => getRecruitStatus(c).state === 'open').length,
    soon: clubs.filter((c) => getRecruitStatus(c).state === 'soon').length,
  }

  // 화면에 보일 목록: 분과 -> 모집중 -> 검색어(이름·소개, 대소문자 무시) 순서로 거른 뒤 정렬
  // useMemo라서 clubs나 필터 값이 바뀔 때만 다시 계산된다
  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const order = { open: 0, soon: 1, closed: 2 }
    return clubs
      .filter((c) => category === '전체' || c.category === category)
      .filter((c) => !openOnly || getRecruitStatus(c).state === 'open')
      .filter((c) => !q || c.name.toLowerCase().includes(q) || (c.intro || '').toLowerCase().includes(q))
      // 모집중(마감 가까운 순) -> 모집 예정 -> 마감
      .sort((a, b) => {
        const sa = getRecruitStatus(a)
        const sb = getRecruitStatus(b)
        if (order[sa.state] !== order[sb.state]) return order[sa.state] - order[sb.state]
        return (sa.dday ?? 0) - (sb.dday ?? 0)
      })
  }, [clubs, keyword, category, openOnly])

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1 border-l-4 border-hgu-blue pl-3">
          <h2 className="text-xl font-bold text-hgu-navy">전체 동아리</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            동아리 소개와 모집 일정을 한 곳에서 확인할 수 있습니다.
            {isUsingSample && ' (현재 샘플 데이터)'}
          </p>
        </div>
        <div className="flex text-center text-sm rounded-md overflow-hidden border border-hgu-gray bg-white">
          <div className="px-4 py-2"><p className="text-gray-500 text-xs">전체</p><p className="font-bold text-hgu-navy text-lg">{counts.total}</p></div>
          <div className="px-4 py-2 border-l border-hgu-gray"><p className="text-gray-500 text-xs">모집중</p><p className="font-bold text-hgu-blue text-lg">{counts.open}</p></div>
          <div className="px-4 py-2 border-l border-hgu-gray"><p className="text-gray-500 text-xs">모집 예정</p><p className="font-bold text-hgu-gold text-lg">{counts.soon}</p></div>
        </div>
      </div>

      {/* 로그인했고 소속 동아리가 있을 때만 보이는 바로가기 줄 */}
      {myClubs.length > 0 && (
        <div className="mt-5 border border-hgu-gold/50 bg-[#faf6ee] rounded-md px-4 py-3 text-sm">
          <span className="font-semibold text-hgu-gold">내 동아리: </span>
          {myClubs.map((c, i) => (
            <span key={c.id}>
              {i > 0 && ', '}
              <Link to={`/clubs/${c.id}`} className="text-hgu-navy underline">{c.name}</Link>
            </span>
          ))}
          <Link to="/my" className="float-right text-hgu-navy font-medium">동아리 관리 &gt;</Link>
        </div>
      )}

      {/* 검색 / 필터 */}
      <form onSubmit={(e) => e.preventDefault()} className="mt-5 flex flex-wrap items-center gap-2">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="동아리 이름 검색"
          className="flex-1 min-w-48 border border-gray-300 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:border-hgu-blue"
        />
        <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} className="accent-hgu-blue" />
          모집중만 보기
        </label>
      </form>

      {/* 분과 탭: 분과마다 색이 다름 */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['전체', ...CATEGORIES].map((cat) => {
          const active = category === cat
          const bg = cat === '전체' ? 'bg-hgu-navy' : clubColor(cat).bg
          return (
            <button key={cat} type="button" onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded text-sm border ${active ? `${bg} text-white border-transparent` : 'bg-white text-gray-600 border-gray-300 hover:border-gray-500'}`}>
              {cat}
            </button>
          )
        })}
      </div>

      <p className="mt-4 mb-2 text-sm text-gray-500">검색 결과 {filtered.length}개</p>

      {/* 상태에 따라 하나만 보여 줌: 로딩 / 오류(다시 시도) / 결과 없음(필터 초기화) / 카드 목록 */}
      {loading ? (
        <p className="py-16 text-center text-gray-400">불러오는 중...</p>
      ) : error ? (
        <div className="py-16 text-center">
          <p className="text-red-600">동아리 목록을 불러오지 못했습니다. ({error})</p>
          <button onClick={reload} className="mt-3 border border-gray-300 rounded-md px-4 py-1.5 text-sm bg-white">다시 시도</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-gray-500">
          조건에 맞는 동아리가 없습니다.
          <button onClick={() => { setKeyword(''); setCategory('전체'); setOpenOnly(false) }}
            className="ml-2 text-hgu-blue underline">필터 초기화</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((club) => <ClubCard key={club.id} club={club} mine={myIds.has(String(club.id))} />)}
        </div>
      )}
    </div>
  )
}
