import { formatCurrency } from '../../utils/format'
import { useForm, Controller } from 'react-hook-form'
import { useData } from '../../context/DataContext'
import { format } from 'date-fns'
import { fineStatuses } from './fineStatus'
import { Field } from '../members/MemberForm'

export default function FineForm({ group, onDone }) {
  const { members, saveFines, fineSettings } = useData()
  const situations = [
    { id: 'attendance-absence', reason: '정모 불참', amount: fineSettings.absenceAmount },
    ...fineSettings.presets,
  ]
  const matchingPreset = group && situations.find(({ reason, amount }) =>
    reason === group.lead.reason && amount === Number(group.lead.amount),
  )
  const { register, handleSubmit, control, watch, setValue, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: group ? {
      ...group.lead, memberIds: group.entries.map(({ memberId }) => memberId), status: 'keep',
      situation: matchingPreset?.id ?? 'other', otherReason: matchingPreset ? '' : group.lead.reason,
    } : {
      memberIds: [], situation: '', otherReason: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), status: 'unpaid', notes: '',
    },
  })
  const status = watch('status')
  const situation = watch('situation')

  async function onSubmit(data) {
    try {
      const reason = data.situation === 'other'
        ? data.otherReason.trim()
        : situations.find(({ id }) => id === data.situation)?.reason
      if (!reason) {
        setError('situation', { message: '벌금 상황을 선택해 주세요.' })
        return
      }
      await saveFines({ ...data, reason }, group?.entries.map(({ id }) => id))
      onDone()
    } catch {
      setError('root', { message: '벌금을 저장하지 못했습니다. 다시 시도해 주세요.' })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">멤버 선택</legend>
        <Controller
          name="memberIds" control={control} rules={{ validate: (ids) => ids.length > 0 || '멤버를 한 명 이상 선택해 주세요.' }}
          render={({ field }) => (
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-cloud-200 p-2 dark:border-white/10">
              {members.map((member) => (
                <label key={member.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm">
                  <input type="checkbox" checked={field.value.includes(member.id)} disabled={isSubmitting}
                    onChange={(event) => field.onChange(event.target.checked
                      ? [...field.value, member.id] : field.value.filter((id) => id !== member.id))} />
                  {member.name}{member.nickname && ` (${member.nickname})`}
                </label>
              ))}
              {!members.length && <p className="text-sm text-ink-400">등록된 멤버가 없습니다.</p>}
            </div>
          )}
        />
        {errors.memberIds && <p role="alert" className="text-sm text-rose-600">{errors.memberIds.message}</p>}
      </fieldset>
      <Field label="벌금 상황" error={errors.situation} required>
        <select className="input" {...register('situation', {
          required: '벌금 상황을 선택해 주세요.',
          onChange: (event) => {
            const preset = situations.find(({ id }) => id === event.target.value)
            setValue('amount', preset?.amount ?? '', { shouldDirty: true, shouldValidate: Boolean(preset) })
          },
        })}>
          <option value="">상황 선택</option>
          {situations.map((preset) => (
            <option key={preset.id} value={preset.id}>{preset.reason} ({formatCurrency(preset.amount)}원)</option>
          ))}
          <option value="other">기타</option>
        </select>
      </Field>
      {situation === 'other' && (
        <Field label="기타 벌금 상황" error={errors.otherReason} required>
          <input {...register('otherReason', { validate: (value, values) => values.situation !== 'other' || Boolean(value.trim()) || '벌금 상황을 입력해 주세요.' })}
            maxLength={120} placeholder="벌금 상황을 입력하세요" className="input" />
        </Field>
      )}
      <Field label="1인당 벌금 금액 (원)" error={errors.amount} required>
        <input type="number" inputMode="numeric" {...register('amount', {
          required: true,
          validate: (value, values) => Number.isSafeInteger(Number(value))
            && Number(value) >= (values.situation === 'attendance-absence' ? 0 : 1),
        })} className="input" />
      </Field>
      <Field label="부과 날짜">
        <input type="date" {...register('date', { required: true })} className="input" />
      </Field>
      <Field label="납부 상태">
        <div className="flex flex-wrap gap-2">
          {group && <StatusToggle name="status" value="keep" register={register} current={status} label="기존 상태 유지" />}
          {fineStatuses.map(({ value, label }) => <StatusToggle key={value} name="status" value={value} register={register} current={status} label={label} />)}
        </div>
      </Field>
      {status === 'paid' && (
        <Field label="납부 날짜">
          <input type="date" {...register('datePaid')} className="input" />
        </Field>
      )}
      <Field label="메모 (선택)">
        <textarea {...register('notes')} rows={2} className="input resize-none" />
      </Field>
      {errors.root && <p role="alert" className="text-sm text-rose-600">{errors.root.message}</p>}
      <button disabled={isSubmitting} className="btn-primary w-full">{group ? '수정 저장' : '추가'}</button>
    </form>
  )
}

function StatusToggle({ name, value, register, current, label }) {
  const active = current === value
  return (
    <label className={`text-center px-3 py-3 rounded-2xl text-sm font-semibold cursor-pointer border ${active ? 'bg-blue-600 text-white border-blue-600' : 'border-cloud-200 dark:border-white/10 text-ink-600 dark:text-cloud-200'}`}>
      <input type="radio" value={value} {...register(name)} className="sr-only" />
      {label}
    </label>
  )
}
