import { useRef, useState } from 'react'
import { ExternalLink, Image, Pencil } from 'lucide-react'
import { useData } from '../context/DataContext'
import { profilePhoto, websiteUrl } from '../features/promotion/clubProfile'

const fields = [
  { name: 'name', label: '동아리 이름', maxLength: 60 },
  { name: 'tagline', label: '한 줄 홍보 문구', maxLength: 160 },
  { name: 'description', label: '동아리 소개', maxLength: 5000, multiline: true },
  { name: 'joinUrl', label: '가입 신청 URL' },
  { name: 'snsLabel', label: '추가적인 동아리 웹페이지 이름', placeholder: '인스타그램', maxLength: 80 },
  { name: 'snsUrl', label: 'URL' },
]

export default function ClubPromotion() {
  const { clubProfile, updateClubProfile } = useData()
  const [editing, setEditing] = useState(false)
  const joinUrl = websiteUrl(clubProfile.joinUrl)
  const snsUrl = websiteUrl(clubProfile.snsUrl)
  const photo = profilePhoto(clubProfile.photo)
  const name = clubProfile.name || 'HAC'

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">동아리 홍보</h2>
        {!editing && (
          <button type="button" className="btn-secondary flex items-center gap-2 px-4" onClick={() => setEditing(true)}>
            <Pencil size={16} /> 홍보 정보 수정
          </button>
        )}
      </div>
      {editing ? (
        <PromotionForm profile={clubProfile} onSave={updateClubProfile} onClose={() => setEditing(false)} />
      ) : (
        <article className="card space-y-5">
          <div className="flex items-center gap-4">
            <ClubPhoto photo={photo} />
            <div className="min-w-0 break-words">
              <h3 className="font-display text-xl font-bold">{name}</h3>
              {clubProfile.tagline && <p className="mt-1 text-sm">{clubProfile.tagline}</p>}
            </div>
          </div>
          {clubProfile.description && (
            <div className="space-y-2">
              <h4 className="font-semibold">동아리 소개</h4>
              <p className="whitespace-pre-wrap break-words text-sm">{clubProfile.description}</p>
            </div>
          )}
          {(joinUrl || snsUrl) && (
            <div className="flex flex-wrap gap-3">
              {joinUrl && <PromotionLink url={joinUrl}>가입 신청</PromotionLink>}
              {snsUrl && <PromotionLink url={snsUrl}>{clubProfile.snsLabel || '동아리 홈페이지'}</PromotionLink>}
            </div>
          )}
        </article>
      )}
    </div>
  )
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
    if (reading || pending.current) return
    const updated = Object.fromEntries(fields.map(({ name }) => [name, (draft[name] ?? '').trim()]))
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
        {fields.map(({ name, label, maxLength, multiline, placeholder }) => {
          const Input = multiline ? 'textarea' : 'input'
          const isUrl = name.endsWith('Url')
          return (
            <div key={name} className="flex items-end gap-2">
              <label className="min-w-0 flex-1 space-y-1 text-sm font-semibold">
                <span>{label}</span>
                <Input className="input font-normal" maxLength={maxLength ?? 2048} value={draft[name] ?? ''}
                  onChange={(event) => update(name, event.target.value)}
                  placeholder={placeholder ?? (isUrl ? 'https://' : undefined)}
                  {...(multiline ? { rows: 5 } : { type: isUrl ? 'url' : 'text' })} />
              </label>
              {draft[name] && (
                <button type="button" aria-label={`${label} 삭제`} className="btn-secondary shrink-0 px-4" onClick={() => update(name, '')}>삭제</button>
              )}
            </div>
          )
        })}
      </fieldset>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary min-w-24 px-4" onClick={onClose} disabled={saving}>취소</button>
        <button type="submit" className="btn-primary min-w-24 px-4" disabled={saving || reading}>{saving ? '저장 중…' : '저장'}</button>
      </div>
    </form>
  )
}
