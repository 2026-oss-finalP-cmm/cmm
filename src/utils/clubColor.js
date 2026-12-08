// 분과별 색 (한동대 UI 색 + 보조색)
// border: 카드 위쪽 줄 / text: 분과 글자 / bg: 분과 탭·표 머리
const COLORS = {
  공연: { border: 'border-t-hgu-gold', text: 'text-hgu-gold', bg: 'bg-hgu-gold' },
  전시: { border: 'border-t-gray-500', text: 'text-gray-600', bg: 'bg-gray-500' },
  종교: { border: 'border-t-hgu-navy', text: 'text-hgu-navy', bg: 'bg-hgu-navy' },
  체육: { border: 'border-t-hgu-blue', text: 'text-hgu-blue', bg: 'bg-hgu-blue' },
  학술: { border: 'border-t-hgu-black', text: 'text-hgu-black', bg: 'bg-hgu-black' },
  봉사: { border: 'border-t-hgu-green', text: 'text-hgu-green', bg: 'bg-hgu-green' },
  전산: { border: 'border-t-hgu-sky', text: 'text-hgu-sky', bg: 'bg-hgu-sky' },
}

// Tailwind는 코드에 적힌 클래스 이름만 CSS로 만들기 때문에 'text-' + 색 처럼 이어 붙이지 않고
// 완성된 클래스 문자열을 표에 그대로 적어 둔다. 모르는 분과는 회색(전시) 색을 쓴다
export function clubColor(category) {
  return COLORS[category] || COLORS['전시']
}
