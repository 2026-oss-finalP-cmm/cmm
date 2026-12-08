import { Link } from 'react-router-dom'
import useClubs from '../hooks/useClubs'
import { useAuth } from '../context/AuthContext'
import ClubCard from '../components/ClubCard'
import { CATEGORIES } from '../data/sampleClubs'
import { getRecruitStatus } from '../utils/recruit'
import { clubColor } from '../utils/clubColor'

// /guide : 동아리 안내
// 비로그인 또는 소속 동아리가 없는 학생에게 가입 방법과 모집 중인 동아리를 보여 준다
// 가입 방법 단계: [제목, 설명]. 화면에서 번호(1~4)를 붙여 순서대로 보여 준다
const STEPS = [
  ['동아리 찾기', '전체 동아리에서 분과나 이름으로 관심 있는 동아리를 찾습니다.'],
  ['모집 기간 확인', '동아리 페이지에서 모집 기간과 마감일(D-day)을 확인합니다.'],
  ['지원하기', '모집 기간에 동아리 페이지의 지원하기 버튼으로 지원서를 냅니다.'],
  ['부원 등록', '회장이 부원으로 등록하면 상단 메뉴에 동아리 관리가 생기고 내 동아리를 볼 수 있습니다.'],
]

// 자주 묻는 질문: <details>를 써서 누르면 펼쳐지게 (별도 state 없이 브라우저 기본 기능)
const FAQ = [
  ['분과는 무엇인가요?', '한동대 중앙동아리는 공연, 전시, 종교, 체육, 학술, 봉사, 전산 7개 분과로 나뉩니다. 전체 동아리 화면의 분과 탭으로 골라 볼 수 있습니다.'],
  ['필수 학기가 있나요?', '동아리마다 다릅니다. 2~4학기 활동을 필수로 정한 동아리가 많으니 지원 전에 동아리 페이지의 소개를 확인하세요.'],
  ['여러 동아리에 가입할 수 있나요?', '가능합니다. 동아리 페이지의 모임 시간이 겹치지 않는지 확인하세요.'],
  ['모집 기간이 끝났으면?', '동아리 페이지의 문의 연락처로 추가 모집 여부를 물어볼 수 있습니다.'],
]

export default function Guide() {
  const { clubs, loading } = useClubs()
  const { user } = useAuth()
  // 지금 모집중인 동아리만 카드로 보여 준다 (전체 목록 링크는 /?open=1 로 Home의 필터를 켠 채 이동)
  const openClubs = clubs.filter((c) => getRecruitStatus(c).state === 'open')

  return (
    <div>
      <div className="border-l-4 border-hgu-blue pl-3">
      <h2 className="text-xl font-bold text-hgu-navy">동아리 안내</h2>
      <p className="text-sm text-gray-500 mt-1">
        {user
          ? `${user.name}님은 아직 소속된 동아리가 없습니다. 아래에서 모집 중인 동아리를 확인해 보세요.`
          : '로그인하면 내가 속한 동아리와 소식을 한 번에 볼 수 있습니다.'}
        {!user && <Link to="/login" className="ml-1 text-hgu-blue underline">로그인</Link>}
      </p>
      </div>

      <h3 className="mt-6 font-semibold text-hgu-navy border-l-4 border-hgu-gold pl-2">가입 방법</h3>
      <ol className="mt-2 bg-white border border-gray-200 rounded-lg divide-y divide-gray-100 text-sm">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-3 px-4 py-3">
            <span className="shrink-0 h-6 w-6 rounded-full bg-hgu-navy text-white text-xs font-bold grid place-items-center">{i + 1}</span>
            <span><b>{title}</b> - <span className="text-gray-600">{text}</span></span>
          </li>
        ))}
      </ol>

      <h3 className="mt-6 font-semibold text-hgu-navy border-l-4 border-hgu-gold pl-2">분과별 동아리 수</h3>
      {/* 분과마다 clubColor 색으로 머리칸을 칠하고, 각 분과 동아리 수를 센다 */}
      <table className="mt-2 w-full bg-white border border-gray-200 rounded-lg text-sm text-center">
        <thead>
          <tr>{CATEGORIES.map((cat) => <th key={cat} className={`py-2 font-medium text-white ${clubColor(cat).bg}`}>{cat}</th>)}</tr>
        </thead>
        <tbody>
          <tr>{CATEGORIES.map((cat) => <td key={cat} className="py-2.5">{clubs.filter((c) => c.category === cat).length}개</td>)}</tr>
        </tbody>
      </table>

      <div className="mt-6 flex items-baseline justify-between">
        <h3 className="font-semibold text-hgu-navy border-l-4 border-hgu-gold pl-2">지금 모집 중인 동아리 ({openClubs.length})</h3>
        <Link to="/?open=1" className="text-sm text-hgu-blue underline">전체 목록에서 보기</Link>
      </div>
      {loading ? (
        <p className="py-8 text-center text-gray-400 text-sm">불러오는 중...</p>
      ) : openClubs.length === 0 ? (
        <p className="py-8 text-center text-gray-400 text-sm">지금 모집 중인 동아리가 없습니다.</p>
      ) : (
        <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {openClubs.map((club) => <ClubCard key={club.id} club={club} />)}
        </div>
      )}

      <h3 className="mt-6 font-semibold text-hgu-navy border-l-4 border-hgu-gold pl-2">자주 묻는 질문</h3>
      <div className="mt-2 bg-white border border-gray-200 rounded-lg divide-y divide-gray-100 text-sm">
        {FAQ.map(([q, a]) => (
          <details key={q} className="px-4 py-3">
            <summary className="cursor-pointer font-medium">{q}</summary>
            <p className="text-gray-600 mt-2">{a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
