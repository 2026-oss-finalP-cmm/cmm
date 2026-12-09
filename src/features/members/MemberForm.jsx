import { useForm } from 'react-hook-form'
import { useData } from '../../context/DataContext'
import { formatPhoneNumber } from '../../utils/format'

export default function MemberForm({ member, onDone }) {
  const { addMember, updateMember } = useData()
  const { register, handleSubmit, setError, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      name: member?.name || '',
      nickname: member?.nickname || '',
      birthDate: member?.birthDate || '',
      phone: formatPhoneNumber(member?.phone),
      notes: member?.notes || '',
      initialPaymentStatus: 'unpaid',
    },
  })

  async function onSubmit({ initialPaymentStatus, ...fields }) {
    const profile = {
      ...fields,
      name: fields.name.trim(),
      nickname: fields.nickname.trim(),
      phone: formatPhoneNumber(fields.phone),
    }
    try {
      if (member) await updateMember(member.id, profile)
      else await addMember({ ...profile, initialPaymentStatus })
      onDone?.()
    } catch {
      setError('root', { message: '회원 정보를 저장하지 못했습니다. 다시 시도해 주세요.' })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Field label="이름" error={errors.name} required>
        <input {...register('name', { validate: (value) => Boolean(value.trim()) || '이름을 입력해 주세요.' })} className="input" />
      </Field>
      <Field label="별명">
        <input {...register('nickname')} className="input" />
      </Field>
      {!member && (
        <fieldset>
          <legend className="mb-1.5 text-xs font-semibold text-ink-600 dark:text-cloud-200">회비 납부 여부</legend>
          <div className="grid grid-cols-2 gap-2">
            {[['paid', '납부'], ['unpaid', '미납부']].map(([value, label]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" value={value} {...register('initialPaymentStatus')} className="peer sr-only" />
                <span className="btn-secondary block text-center peer-checked:bg-blue-600 peer-checked:text-white dark:peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Field label="생일" error={errors.birthDate} required>
        <input type="date" {...register('birthDate', { required: '생일을 입력해 주세요.' })} className="input" />
      </Field>
      <Field label="전화번호" error={errors.phone} required>
        <input type="tel" autoComplete="tel" placeholder="010-1234-5678" className="input" {...register('phone', {
          onBlur: (event) => setValue('phone', formatPhoneNumber(event.target.value)),
          validate: (value) => {
            const phone = formatPhoneNumber(value)
            if (!phone) return '전화번호를 입력해 주세요.'
            return /^\d{3}-\d{4}-\d{4}$/.test(phone)
              || phone === formatPhoneNumber(member?.phone)
              || '전화번호를 010-1234-5678 형식으로 입력해 주세요.'
          },
        })} />
      </Field>
      <Field label="메모">
        <textarea {...register('notes')} rows={2} className="input resize-none" />
      </Field>
      {errors.root && <p role="alert" className="text-sm text-rose-500">{errors.root.message}</p>}
      <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
        {member ? '변경사항 저장' : '멤버 추가'}
      </button>
    </form>
  )
}

export function Field({ label, error, required, children }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-ink-600 dark:text-cloud-200 mb-1.5 block">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {error && <span className="text-xs text-rose-500 mt-1 block">{error.message}</span>}
    </label>
  )
}
