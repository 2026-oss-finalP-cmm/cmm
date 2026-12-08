// 모집 기간(시작일·마감일)으로 "모집중 D-n / 모집 예정 / 모집 마감" 상태를 계산합니다.
// 날짜는 'YYYY-MM-DD' 문자열로 받습니다. (MockAPI에서도 같은 형식으로 저장할 예정)

const DAY = 24 * 60 * 60 * 1000

// 'YYYY-MM-DD'를 '내 컴퓨터 시간 기준' 자정 Date로 바꿉니다.
// new Date('2026-12-07')은 UTC로 해석돼 하루가 밀릴 수 있어서 직접 나눕니다.
export function parseDate(str) {
  const [y, m, d] = String(str).split('-').map(Number)
  return new Date(y, m - 1, d)
}

function startOfToday(now = new Date()) {
  const t = new Date(now)
  t.setHours(0, 0, 0, 0)
  return t
}

// 오늘에서 n일 뒤 날짜를 'YYYY-MM-DD'로 돌려줍니다. (샘플 데이터용)
export function dateFromToday(n) {
  const t = startOfToday()
  t.setDate(t.getDate() + n)
  const mm = String(t.getMonth() + 1).padStart(2, '0')
  const dd = String(t.getDate()).padStart(2, '0')
  return `${t.getFullYear()}-${mm}-${dd}`
}

// '2026-12-07' → '12.07'
export function formatMD(str) {
  const d = parseDate(str)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

// state: 'open'(모집중) | 'soon'(모집 예정) | 'closed'(모집 마감)
export function getRecruitStatus(club, now = new Date()) {
  const today = startOfToday(now)
  const start = parseDate(club.recruitStart)
  const end = parseDate(club.recruitEnd)

  if (today < start) {
    const dday = Math.round((start - today) / DAY)
    return { state: 'soon', dday, label: `${start.getMonth() + 1}.${start.getDate()} 모집 시작` }
  }
  if (today <= end) {
    const dday = Math.round((end - today) / DAY)
    return { state: 'open', dday, label: dday === 0 ? '모집중 (D-Day)' : `모집중 (D-${dday})` }
  }
  return { state: 'closed', dday: null, label: '모집 마감' }
}
