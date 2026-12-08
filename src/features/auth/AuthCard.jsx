// 로그인 / 회원가입 화면 공통 틀
export default function AuthCard({ title, children, footer }) {
  return (
    <div className="max-w-sm mx-auto mt-6">
      <div className="bg-white border border-gray-200 border-t-4 border-t-hgu-navy rounded-md p-6">
        <h2 className="text-xl font-bold mb-5 text-hgu-navy">{title}</h2>
        {children}
      </div>
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  )
}

// 라벨 + 입력칸 + 오류 문구 한 묶음. error는 react-hook-form의 errors.필드명 객체
export function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm text-gray-700 mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error.message}</p>}
    </div>
  )
}

// 로그인·회원가입 입력칸과 버튼이 같은 모양을 쓰도록 클래스 문자열을 공유
export const inputClass = 'w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-hgu-blue'
export const buttonClass = 'w-full bg-hgu-blue hover:bg-hgu-blue-dark disabled:opacity-60 text-white text-sm font-semibold rounded-md py-2.5'

// 학번: 숫자 8자리 (예: 22300133). register('studentId', STUDENT_ID_RULE)로 두 화면이 같은 규칙을 쓴다
export const STUDENT_ID_RULE = {
  required: '학번을 입력하세요',
  pattern: { value: /^\d{8}$/, message: '학번은 숫자 8자리입니다 (예: 22300133)' },
}
