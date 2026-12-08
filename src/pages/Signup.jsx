import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AuthCard, { Field, STUDENT_ID_RULE, inputClass, buttonClass } from '../features/auth/AuthCard'

// /signup : 학생 계정 만들기 (이름·학번·비밀번호). 가입하면 바로 로그인됩니다.
// 동아리 소속은 각 동아리 회장이 부원으로 등록해 줘야 생깁니다.
export default function Signup() {
  const { user, signup } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  // watch('password'): 비밀번호 확인 칸 검사(validate)에서 위 칸 값과 같은지 비교할 때 쓴다
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm()

  if (user) return <Navigate to="/" replace />

  // AuthContext.signup -> api/mockapi.createUser: 같은 학번이 있으면 오류, 없으면 users에 추가
  // (새 계정은 role 'student', clubIds [] 로 만들어지고 곧바로 로그인 상태가 된다)
  // password2(확인용)는 저장하지 않으려고 구조분해로 필요한 값만 꺼낸다
  async function onSubmit({ name, studentId, password }) {
    setError('')
    try {
      await signup({ name: name.trim(), studentId, password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || '회원가입에 실패했습니다')
    }
  }

  return (
    <AuthCard title="회원가입">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="이름" error={errors.name}>
          <input className={inputClass} placeholder="홍길동" {...register('name', { required: '이름을 입력하세요' })} />
        </Field>
        <Field label="학번" error={errors.studentId}>
          <input className={inputClass} inputMode="numeric" maxLength={8} placeholder="예) 22300133" {...register('studentId', STUDENT_ID_RULE)} />
        </Field>
        <Field label="비밀번호" error={errors.password}>
          <input type="password" className={inputClass} placeholder="4자 이상"
            {...register('password', { required: '비밀번호를 입력하세요', minLength: { value: 4, message: '4자 이상 입력하세요' } })} />
        </Field>
        <Field label="비밀번호 확인" error={errors.password2}>
          <input type="password" className={inputClass} placeholder="한 번 더 입력"
            {...register('password2', { validate: (v) => v === watch('password') || '비밀번호가 서로 달라요' })} />
        </Field>
        {error && <p className="text-sm text-rose-500" role="alert">{error}</p>}
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? '가입 중...' : '가입하기'}
        </button>
        <p className="text-center text-sm text-gray-500">
          이미 계정이 있나요? <Link to="/login" className="text-hgu-blue underline">로그인</Link>
        </p>
      </form>
    </AuthCard>
  )
}
