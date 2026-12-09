import { useRef, useState } from 'react'
import { isValid, parseISO } from 'date-fns'
import { ExternalLink, Image, Pencil, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { profilePhoto, websiteUrl } from '../features/promotion/clubProfile'

const divisions = ['공연분과', '전시분과', '종교분과', '체육분과', '학술분과', '봉사분과', '전산분과']

const sections = [
  {
    fields: [
      { name: 'name', label: '동아리 이름', readOnly: true },
      { name: 'roomLocation', label: '동아리실 위치', maxLength: 160 },
      { name: 'division', label: '분과', options: divisions },
      { name: 'tagline', label: '한 줄 홍보 문구', maxLength: 160 },
      { name: 'description', label: '동아리 소개', maxLength: 5000, multiline: true },
    ],
  },
  {
    title: '동아리 모집예정',
    fields: [
      { name: 'joinUrl', label: '가입 신청 URL', type: 'url' },
      { name: 'recruitmentStart', label: '모집 시작일', type: 'date' },
      { name: 'recruitmentEnd', label: '모집 마감일', type: 'date' },
    ],
  },
  {
    fields: [
      { name: 'snsLabel', label: '추가적인 동아리 웹페이지 이름', placeholder: '인스타그램', maxLength: 80 },
      { name: 'snsUrl', label: 'URL', type: 'url' },
    ],
  },
]

const editableFields = sections.flatMap(({ fields }) => fields).filter(({ readOnly }) => !readOnly)
const recruitmentWarnings = {
  recruitmentStart: '주의: 모집 시작일은 마감일보다 늦을 수 없습니다.',
  recruitmentEnd: '주의: 모집 마감일은 시작일보다 빠를 수 없습니다.',
}
const dateFormatter = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long' })

export default function ClubPromotion() {
  const { clubProfile, updateClubProfile, isPresident } = useData()
  const [editing, setEditing] = useState(false)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">동아리 홍보</h2>
        {isPresident && !editing && (
          <button type="button" className="btn-secondary flex items-center gap-2 px-4" onClick={() => setEditing(true)}>
            <Pencil size={16} aria-hidden="true" /> 편집
          </button>
        )}
      </div>
      {isPresident && editing ? (
        <PromotionForm profile={clubProfile} onSave={updateClubProfile} onClose={() => setEditing(false)} />
      ) : (
        <article className="card space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">동아리 이미지</h3>
            <ClubPhoto photo={profilePhoto(clubProfile.photo)} />
          </div>
          {sections.map(({ title, fields }) => (
            <div key={fields[0].name} className="space-y-3 border-t border-cloud-200 pt-4 dark:border-white/10">
              {title && <h3 className="font-display font-bold">{title}</h3>}
              <dl className="space-y-3">
                {fields.map((field) => (
                  <div key={field.name} className="space-y-1">
                    <dt className="text-sm font-semibold">{field.label}</dt>
                    <dd className="whitespace-pre-wrap break-words text-sm">
                      <ProfileValue field={field} profile={clubProfile} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </article>
      )}
    </div>
  )
}

function ProfileValue({ field, profile }) {
  const value = profile[field.name]
  if (field.name === 'name') return value
  if (field.type === 'url') {
    const url = websiteUrl(value)
    if (url) {
      const label = field.name === 'joinUrl' ? '가입 신청' : profile.snsLabel || '동아리 홈페이지'
      return <PromotionLink url={url}>{label}</PromotionLink>
    }
  } else if (field.type === 'date' && value) {
    const date = parseISO(value)
    if (isValid(date)) return <time dateTime={value}>{dateFormatter.format(date)}</time>
  } else if (value) {
    return value
  }
  return <span className="text-ink-400">미등록</span>
}

function ClubPhoto({ photo }) {
  return (
    <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-cloud-100 text-ink-400 dark:bg-white/10">
      {photo ? <img src={photo} alt="동아리 프로필 사진" className="h-full w-full object-cover" /> : <Image size={26} aria-hidden="true" />}
    </div>
  )
}

function PromotionLink({ url, children }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex max-w-full items-center gap-2 px-4">
      <span className="break-all">{children}</span><ExternalLink size={15} className="shrink-0" aria-hidden="true" />
    </a>
  )
}

function PromotionForm({ profile, onSave, onClose }) {
  const [draft, setDraft] = useState(profile)
  const [saving, setSaving] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const invalidPeriod = Boolean(draft.recruitmentStart && draft.recruitmentEnd
    && parseISO(draft.recruitmentStart) > parseISO(draft.recruitmentEnd))

  function update(name, value) {
    setDraft((current) => ({ ...current, [name]: value }))
  }

  function pickPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      setError('5MB 이하의 JPG, PNG, WebP 또는 GIF 사진을 선택해 주세요.')
      return
    }
    setReading(true)
    setError('')
    const reader = new FileReader()
    reader.onload = () => {
      update('photo', profilePhoto(reader.result))
      setReading(false)
    }
    reader.onerror = () => {
      setError('사진을 읽지 못했습니다. 다시 선택해 주세요.')
      setReading(false)
    }
    reader.readAsDataURL(file)
  }

  async function save(event) {
    event.preventDefault()
    if (reading || pending.current || invalidPeriod) return
    const updated = Object.fromEntries(editableFields.map(({ name }) => [name, (draft[name] ?? '').trim()]))
    for (const name of ['joinUrl', 'snsUrl']) {
      if (updated[name] && !websiteUrl(updated[name])) {
        setError('가입 신청 URL과 추가 URL에는 http:// 또는 https://로 시작하는 주소를 입력해 주세요.')
        return
      }
    }

    pending.current = true
    setSaving(true)
    setError('')
    try {
      await onSave({ ...updated, photo: profilePhoto(draft.photo) })
      onClose()
    } catch {
      setError('홍보 정보를 저장하지 못했습니다. 다시 시도해 주세요.')
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return (
    <form className="card space-y-5" onSubmit={save} noValidate>
      <fieldset className="space-y-5" disabled={saving}>
        <div className="flex flex-wrap items-center gap-3">
          <ClubPhoto photo={profilePhoto(draft.photo)} />
          <div className="space-y-2">
            <label className="block space-y-1 text-sm font-semibold">
              <span>동아리 이미지</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={reading}
                className="block max-w-full text-sm" onChange={pickPhoto} />
            </label>
            {draft.photo && (
              <button type="button" className="text-sm text-rose-600 dark:text-rose-400" disabled={reading} onClick={() => update('photo', '')}>사진 삭제</button>
            )}
          </div>
        </div>
        {sections.map(({ title, fields }) => (
          <fieldset key={fields[0].name} className="space-y-3 border-t border-cloud-200 pt-4 dark:border-white/10">
            {title && <legend className="pr-2 font-display font-bold">{title}</legend>}
            {fields.map((field) => (
              <PromotionField key={field.name} field={field} value={draft[field.name]} onChange={update}
                warning={invalidPeriod ? recruitmentWarnings[field.name] : undefined} />
            ))}
          </fieldset>
        ))}
      </fieldset>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary min-w-24 px-4" onClick={onClose} disabled={saving}>취소</button>
        <button type="submit" className="btn-primary min-w-24 px-4" disabled={saving || reading || invalidPeriod}>{saving ? '저장 중…' : '저장'}</button>
      </div>
    </form>
  )
}


function PromotionField({ field, value = '', onChange, warning }) {
  const { name, label, maxLength, multiline, placeholder, options, readOnly, type = 'text' } = field
  const Input = multiline ? 'textarea' : 'input'

  return (
    <div>
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1 space-y-1 text-sm font-semibold">
          <span>{label}</span>
          {options ? (
            <select className="input font-normal" value={value} onChange={(event) => onChange(name, event.target.value)}>
              <option value="">분과 선택</option>
              {options.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          ) : (
            <Input className="input font-normal" maxLength={maxLength ?? 2048}
              value={readOnly ? value || 'HAC' : value}
              readOnly={readOnly}
              aria-invalid={warning ? true : undefined}
              aria-describedby={warning ? `${name}-warning` : undefined}
              onChange={readOnly ? undefined : (event) => onChange(name, event.target.value)}
              placeholder={placeholder ?? (type === 'url' ? 'https://' : undefined)}
              {...(multiline ? { rows: 5 } : { type })} />
          )}
        </label>
        {value && !readOnly && !options && (
          <button type="button" aria-label={`${label} 삭제`} className="btn-secondary shrink-0 px-4" onClick={() => onChange(name, '')}>
            <Trash2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {warning && <p id={`${name}-warning`} role="alert" className="mt-1 text-sm text-rose-600 dark:text-rose-400">{warning}</p>}
    </div>
  )
}
