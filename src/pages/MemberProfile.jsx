import { memberStatusLabels } from '../features/members/memberStatus'
import { useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Phone, Calendar, Wallet, Receipt, Pencil, Trash2, Play, Power, GraduationCap } from 'lucide-react'
import { useData } from '../context/DataContext'
import { formatCurrency, formatDate, formatPhoneNumber } from '../utils/format'
import { format } from 'date-fns'
import FinePaymentButtons from '../features/fines/FinePaymentButtons'
import StatusPill from '../components/StatusPill'
import Sheet from '../components/Sheet'
import MemberForm from '../features/members/MemberForm'
import ExpelMemberDialog from '../features/members/ExpelMemberDialog'
import EmptyState from '../components/EmptyState'
import { attendanceCounts } from '../features/fines/fineSettings'

const statusIcons = { active: Play, inactive: Power, graduated: GraduationCap }

export default function MemberProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { members, fines, attendanceRecords, schedule, updateFine, updateMember, deleteMember, pushToast, isPresident, ownMember } = useData()
  const [editOpen, setEditOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [changingStatus, setChangingStatus] = useState(false)

  const attendance = useMemo(() => attendanceCounts(attendanceRecords).get(id), [attendanceRecords, id])
  const member = members.find((m) => m.id === id)
  const memberFines = useMemo(() => fines.filter((f) => f.memberId === id).sort((a, b) => b.date.localeCompare(a.date)), [fines, id])

  if (!member) {
    return <EmptyState title="Member not found" message="This member may have been removed." action={<button onClick={() => navigate('../members')} className="btn-primary px-5">Back to Members</button>} />
  }

  const canViewFines = isPresident || ownMember?.id === id
  const semester = schedule.current

  async function changeMemberStatus(status) {
    if (changingStatus) return
    setChangingStatus(true)
    try {
      await updateMember(member.id, { status })
    } catch {
      pushToast('멤버 상태를 저장하지 못했습니다.', 'danger')
    } finally {
      setChangingStatus(false)
    }
  }

  async function changeFineStatus(fine, status) {
    try {
      await updateFine(fine.id, { status, datePaid: status === 'paid' ? format(new Date(), 'yyyy-MM-dd') : '' })
    } catch {
      pushToast('납부 상태를 저장하지 못했습니다.', 'danger')
    }
  }
  const duesLabel = member.semesterDues?.[semester.id] === 'paid' ? '납부' : '미납부'

  return (
    <div className="space-y-5">
      <button onClick={() => navigate('../members')} className="flex items-center gap-1.5 text-sm font-medium text-ink-600 dark:text-cloud-200">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="card flex items-start gap-4">
        <div className="h-16 w-16 rounded-3xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white grid place-items-center font-display font-extrabold text-xl shrink-0">
          {member.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display font-extrabold text-xl text-ink-900 dark:text-white">{member.name}</h2>
            <StatusPill status={member.status} />
          </div>
          <h3 className="mt-3 text-sm font-semibold">기본 인적사항</h3>
          <dl className="mt-2 grid gap-2 text-xs text-ink-600 dark:text-cloud-200 sm:grid-cols-2">
            <div className="flex items-center gap-1.5"><dt>별명</dt><dd>{member.nickname || '미입력'}</dd></div>
            <div className="flex items-center gap-1.5"><Calendar size={13} aria-hidden="true" /><dt>생일</dt><dd>{member.birthDate || '미입력'}</dd></div>
            <div className="flex items-center gap-1.5"><Phone size={13} aria-hidden="true" /><dt>전화번호</dt><dd>{formatPhoneNumber(member.phone) || '미입력'}</dd></div>
            {(isPresident || ownMember?.id === id) && member.status === 'active' && <div className="flex items-center gap-1.5"><Wallet size={13} aria-hidden="true" /><dt>이번 학기 회비</dt><dd>{duesLabel}</dd></div>}
          </dl>
          {member.notes && <p className="text-sm text-ink-600 dark:text-cloud-200 mt-2">{member.notes}</p>}
        </div>
      </div>

      {isPresident && <div className="flex flex-wrap gap-2">
        <button onClick={() => setEditOpen(true)} className="btn-secondary flex-1 flex items-center justify-center gap-2"><Pencil size={16} aria-hidden="true" /> 편집하기</button>
        {Object.entries(memberStatusLabels).filter(([status]) => status !== member.status).map(([status, label]) => {
          const Icon = statusIcons[status]
          return (
            <button key={status} type="button" disabled={changingStatus} onClick={() => changeMemberStatus(status)}
              className="btn-secondary flex flex-1 items-center justify-center gap-2 whitespace-nowrap px-3 disabled:opacity-60">
              <Icon size={16} aria-hidden="true" /> {label}로 변경
            </button>
          )
        })}
        {member.status === 'graduated' && (
          <button type="button" disabled={changingStatus}
            onClick={() => changeMemberStatus(member.statusBeforeGraduation === 'active' ? 'active' : 'inactive')}
            className="btn-secondary flex flex-1 items-center justify-center gap-2 whitespace-nowrap px-3 disabled:opacity-60">
            <GraduationCap size={16} aria-hidden="true" /> 졸업 전환 취소
          </button>
        )}
        <button type="button" onClick={() => setConfirmOpen(true)}
          className="flex shrink-0 items-center gap-2 rounded-2xl bg-rose-500/10 px-3.5 py-3 text-sm font-semibold text-rose-600 dark:text-rose-400">
          <Trash2 size={18} aria-hidden="true" /> 제명하기
        </button>
      </div>}

      <div className="grid grid-cols-2 gap-3">
        <MiniStat label="정모 불참 횟수" value={`${attendance?.absences ?? 0}회`} tone="amber" />
        {canViewFines && <MiniStat label="벌금 횟수" value={`${memberFines.length}회`} tone="rose" />}
      </div>

      {canViewFines && <div className="card">
        <h3 className="mb-3 flex items-center gap-2 font-display font-bold"><Receipt size={16} aria-hidden="true" /> 벌금 납부 기록</h3>
        {memberFines.length === 0 ? <p className="text-sm text-ink-400 py-4 text-center">벌금 납부 기록이 없습니다.</p> : (
          <ul className="divide-y divide-cloud-100 dark:divide-white/5">
            {memberFines.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-900 dark:text-white truncate">{f.reason}</p>
                  <p className="text-xs text-ink-400">{formatDate(f.date)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-ink-900 dark:text-white">{formatCurrency(f.amount)}원</span>
                  {isPresident ? <FinePaymentButtons fine={{ ...f, memberName: member.name }} onChange={changeFineStatus} />
                    : <span className="text-sm">{f.status === 'paid' ? '납부' : '미납'}</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>}

      {isPresident && <Sheet open={editOpen} onClose={() => setEditOpen(false)} title="회원 정보 수정">
        <MemberForm member={member} onDone={() => setEditOpen(false)} />
      </Sheet>}
      {isPresident && confirmOpen && (
        <ExpelMemberDialog onCancel={() => setConfirmOpen(false)} onConfirm={async () => {
          await deleteMember(member.id)
          setConfirmOpen(false)
          navigate('../members')
        }} />
      )}
    </div>
  )
}

function MiniStat({ label, value, tone }) {
  const tones = { amber: 'text-amber-600', rose: 'text-rose-600' }
  return (
    <div className="card">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
      <p className={`font-display font-extrabold text-lg mt-1 ${tones[tone]}`}>{value}</p>
    </div>
  )
}
