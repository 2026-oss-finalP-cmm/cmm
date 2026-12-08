import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SAMPLE_USERS } from '../data/sampleUsers'
import AuthCard, { Field, STUDENT_ID_RULE, inputClass, buttonClass } from '../features/auth/AuthCard'

// /login : 학번(8자리)·비밀번호로 로그인 → 원래 가려던 화면 또는 첫 화면으로
export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  // RequireAuth가 /my 등에서 튕겨 보냈다면 location.state.from에 원래 가려던 주소가 들어 있다
  const location = useLocation()
  const [error, setError] = useState('')
  // react-hook-form: register로 입력칸을 연결하고, 규칙(STUDENT_ID_RULE 등)을 통과해야 onSubmit이 실행된다
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { studentId: '', password: '' },
  })

  // 이미 로그인 상태로 /login에 오면 바로 돌려보낸다
  if (user) return <Navigate to={location.state?.from || '/'} replace />

  // AuthContext.login -> api/mockapi.login(학번으로 users 조회 후 비밀번호 비교)
  // 성공하면 user가 localStorage에 저장되고, 실패하면 throw된 메시지를 화면에 보여 준다
  async function onSubmit(values) {
    setError('')
    try {
      await login(values.studentId, values.password)
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message || '로그인에 실패했습니다')
    }
  }

  return (
    <AuthCard
      title="로그인"
      footer={
        <div className="text-xs text-gray-500 border border-gray-200 bg-white rounded-lg p-3">
          <p className="font-semibold text-gray-700">테스트 계정 (비밀번호 1234)</p>
          <ul className="mt-1 space-y-0.5">
            {SAMPLE_USERS.map((u) => (
              <li key={u.id}>
                {/* 누르면 입력칸에 학번·비밀번호를 채워 줌 (시연용) */}
                <button type="button" className="hover:underline"
                  onClick={() => { setValue('studentId', u.studentId); setValue('password', u.password) }}>
                  {u.studentId} {u.name} ({u.role === 'admin' ? '회장' : '학생'})
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2">* MockAPI는 실제 인증 기능이 없어서 간단한 로그인으로 구현했습니다.</p>
        </div>
      }
    >
      {location.state?.from && <p className="mb-4 text-sm text-orange-700 bg-orange-50 border border-orange-200 rounded-md px-3 py-2">로그인이 필요한 화면입니다.</p>}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="학번" error={errors.studentId}>
          <input className={inputClass} inputMode="numeric" maxLength={8} placeholder="예) 22300133" {...register('studentId', STUDENT_ID_RULE)} />
        </Field>
        <Field label="비밀번호" error={errors.password}>
          <input type="password" className={inputClass} placeholder="비밀번호" {...register('password', { required: '비밀번호를 입력하세요' })} />
        </Field>
        {error && <p className="text-sm text-rose-500" role="alert">{error}</p>}
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? '확인 중...' : '로그인'}
        </button>
        <p className="text-center text-sm text-gray-500">
          처음이신가요? <Link to="/signup" className="text-hgu-blue underline">회원가입</Link>
        </p>
      </form>
    </AuthCard>
  )
}
