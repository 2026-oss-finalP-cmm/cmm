const overnight = ['또 와주셨군요!', '안녕하세요!']
const morning = ['좋은 아침이에요!', '수업 화이팅이에요!']
const afternoon = ['점심은 맛있게 드셨나요?', '졸리면 커피 한 잔 어떠세요?', '동방에서 잠시 쉬어가면 어떨까요?']
const earlyEvening = ['좋은 밤입니다!', '동방 사람들과 밥 같이 먹는 건 어떠세요?']
const lateEvening = ['좋은 밤입니다!']

export function dashboardGreeting(hour, random) {
  const options = hour < 7 ? overnight : hour < 12 ? morning : hour < 18 ? afternoon : hour < 20 ? earlyEvening : lateEvening
  return options[Math.floor(random * options.length)]
}
