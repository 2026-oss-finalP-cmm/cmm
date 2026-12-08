// 시연용 계정입니다. MockAPI users 리소스에도 같은 칸 이름으로 넣으면 됩니다.
// MockAPI는 진짜 인증이 없어서 비밀번호를 그대로 저장합니다. (실제 비밀번호 사용 금지)
// studentId: 학번 8자리 (예: 22300133)
// role: 'student'(학생) | 'admin'(동아리 회장)
// clubIds: 소속(회장은 관리하는) 동아리 id 목록 (6=미르, 35=한방 스윙스, 37=H-MILAN, 47=CRA)
export const SAMPLE_USERS = [
  { id: 'u1', studentId: '22300133', name: '김학생', password: '1234', role: 'student', clubIds: ['35'] },
  { id: 'u2', studentId: '22500101', name: '이신입', password: '1234', role: 'student', clubIds: [] },
  { id: 'u3', studentId: '22400202', name: '정부원', password: '1234', role: 'student', clubIds: ['37'] },
  { id: 'u4', studentId: '22100001', name: '박회장', password: '1234', role: 'admin', clubIds: ['6'] },
  { id: 'u5', studentId: '22200002', name: '최회장', password: '1234', role: 'admin', clubIds: ['47'] },
]
