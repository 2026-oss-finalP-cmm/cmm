import { addDays, startOfDay } from 'date-fns'
import { semesterSchedule } from '../utils/semester'
import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { getAll, getDB, put, remove, exportAllData, importAllData, STORES } from '../db/db'
import { createMember, saveMemberChanges, saveSemesterDues } from '../db/memberRepository'
import { loadClubMembersAndMonths } from '../features/management/clubRoster'
import { addClubMembership, removeClubMembership, updateClub } from '../api/mockapi'
import { useAuth } from './AuthContext'
import { uid } from '../utils/format'
import { loadClubProfile, saveClubProfile } from '../features/promotion/clubProfile'
import { deleteAttendance, preserveAttendanceAndDeleteMember, saveAttendance } from '../features/attendance/attendanceRepository'

import { defaultFineSettings, loadFineSettings, saveFineSettings } from '../features/fines/fineSettings'

import { deleteFineBatch, saveFineBatch } from '../features/fines/fineRecords'

const DataContext = createContext(null)

function requirePresident(isPresident) {
  if (!isPresident) throw new Error('회장 권한이 필요합니다.')
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside DataProvider')
  return ctx
}

export function DataProvider({ club, roster, account, children }) {
  // The pre-merge IndexedDB belongs to HAC. Other clubs are keyed by their platform ID.
  const clubId = String(club.id)
  const storageKey = club.name.trim().toUpperCase() === 'HAC' ? undefined : clubId
  const isPresident = account.role === 'president'
  const { refreshUser } = useAuth()
  const actor = useMemo(() => ({ ...account, clubId, storageKey }), [account, clubId, storageKey])
  const [clubProfile, setClubProfile] = useState({})
  const [semesterOverrides, setSemesterOverrides] = useState({})
  const [today, setToday] = useState(() => new Date())
  const schedule = useMemo(() => semesterSchedule(today, semesterOverrides), [today, semesterOverrides])
  const [members, setMembers] = useState([])
  const [months, setMonths] = useState([])
  const [payments, setPayments] = useState([])
  const [fines, setFines] = useState([])
  const [attendanceRecords, setAttendanceRecords] = useState([])
  const [fineSettings, setFineSettings] = useState(defaultFineSettings)
  const [expenses, setExpenses] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [saveStatus, setSaveStatus] = useState('saved') // 'saving' | 'saved'
  const [toasts, setToasts] = useState([])
  const [lastDeleted, setLastDeleted] = useState(null)
  const savingTimer = useRef(null)

  useEffect(() => {
    const refresh = () => setToday(new Date())
    const resetAt = addDays(startOfDay(today), 1).getTime()
    const timer = setTimeout(refresh, Math.max(0, resetAt - Date.now()))
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [today])

  const flashSaving = useCallback(() => {
    setSaveStatus('saving')
    if (savingTimer.current) clearTimeout(savingTimer.current)
    savingTimer.current = setTimeout(() => setSaveStatus('saved'), 500)
  }, [])

  const pushToast = useCallback((message, type = 'success') => {
    const id = uid('toast')
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const logActivity = useCallback(async (text) => {
    const entry = { id: uid('act'), text, at: Date.now() }
    setActivity((a) => [entry, ...a].slice(0, 200))
    await put(STORES.activity, entry, storageKey)
  }, [storageKey])

  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const { members: m, months: mo, storedMemberIds } = await loadClubMembersAndMonths(roster, storageKey)
        const [pay, fi, ex, act, profile, attendance, settings, db] = await Promise.all([
          getAll(STORES.payments, storageKey),
          getAll(STORES.fines, storageKey),
          getAll(STORES.expenses, storageKey),
          getAll(STORES.activity, storageKey),
          loadClubProfile(club, storageKey),
          getAll(STORES.attendance, storageKey),
          loadFineSettings(storageKey),
          getDB(storageKey),
        ])
        const semesterSettings = await db.get(STORES.meta, 'semesterOverrides')

        // Remove records orphaned by earlier versions, keeping records of former linked members.
        const orphanPayments = pay.filter(({ memberId }) => !storedMemberIds.has(memberId))
        const orphanFines = fi.filter(({ memberId }) => !storedMemberIds.has(memberId))
        await Promise.all([
          ...orphanPayments.map(({ id }) => remove(STORES.payments, id, storageKey)),
          ...orphanFines.map(({ id }) => remove(STORES.fines, id, storageKey)),
        ])

        if (cancelled) return
        setSemesterOverrides(semesterSettings?.value ?? {})
        setClubProfile(profile)
        setMembers(m)
        setMonths(mo)
        setPayments(pay.filter(({ memberId }) => storedMemberIds.has(memberId)))
        setAttendanceRecords(attendance)
        setFineSettings(settings)
        setFines(fi.filter(({ memberId }) => storedMemberIds.has(memberId)))
        setExpenses(ex)
        setActivity(act.sort((a, b) => b.at - a.at))
      } catch (err) {
        // Never leave the app stuck on the loading screen — surface a real error instead.
        console.error('Failed to load club data:', err)
        if (!cancelled) setLoadError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [club, roster, storageKey])

  // ---------- Members ----------
  const addMember = useCallback(async (data) => {
    requirePresident(isPresident)
    flashSaving()
    const member = await createMember(data, schedule.current.id, storageKey)
    setMembers((list) => [...list, member])
    logActivity(`멤버 추가 · ${member.name}`)
    pushToast(`${member.name} 멤버를 추가했습니다.`)
    return member
  }, [flashSaving, logActivity, pushToast, schedule.current.id, storageKey, isPresident])

  // 학번으로 부원 등록: MockAPI 계정에 이 동아리를 넣고(내 동아리·관리 창에 들어올 수 있게 됨)
  // 이 동아리의 멤버 목록(IndexedDB)에도 계정과 연결된 멤버를 바로 추가한다
  const addAccountMember = useCallback(async (studentId) => {
    requirePresident(isPresident)
    const account = await addClubMembership(studentId, clubId)
    const memberId = `account:${account.id}`
    const existing = members.find((m) => m.id === memberId)
    const member = existing ?? {
      id: memberId, accountId: account.id, name: account.name, status: 'active',
      joiningDate: new Date().toISOString().slice(0, 10), semesterDues: {}, createdAt: Date.now(),
    }
    await put(STORES.members, member, storageKey)
    if (!existing) setMembers((list) => [...list, member])
    logActivity(`부원 등록 · ${account.name} (${account.studentId})`)
    pushToast(`${account.name} 학생을 부원으로 등록했습니다.`)
    return member
  }, [isPresident, clubId, members, storageKey, logActivity, pushToast])

  const updateMember = useCallback(async (id, patch) => {
    requirePresident(isPresident)
    flashSaving()
    const updated = await saveMemberChanges(id, patch, storageKey)
    setMembers((list) => list.map((member) => member.id === id ? updated : member))
    logActivity('멤버 정보 수정')
  }, [flashSaving, logActivity, storageKey, isPresident])

  const updateSemesterReset = useCallback(async (date, semesterId) => {
    requirePresident(isPresident)
    const db = await getDB(storageKey)
    const tx = db.transaction(STORES.meta, 'readwrite')
    const previous = await tx.store.get('semesterOverrides')
    const value = previous?.value ?? {}
    const nextSchedule = semesterSchedule(new Date(), value)
    if (semesterId !== nextSchedule.next.id || date < nextSchedule.earliest || date > nextSchedule.latest) {
      throw new Error('설정 가능한 날짜를 선택해 주세요.')
    }
    const updated = { ...value, [nextSchedule.next.id]: date }
    await Promise.all([tx.store.put({ key: 'semesterOverrides', value: updated }), tx.done])
    setSemesterOverrides(updated)
  }, [storageKey, isPresident])

  const setSemesterDues = useCallback(async (id, semesterId, status) => {
    requirePresident(isPresident)
    const updated = await saveSemesterDues(id, semesterId, status, storageKey)
    setMembers((list) => list.map((member) => member.id === id ? updated : member))
  }, [storageKey, isPresident])

  const deleteMember = useCallback(async (id) => {
    requirePresident(isPresident)
    flashSaving()
    const target = members.find((m) => m.id === id)
    if (target?.accountId) await removeClubMembership(target.accountId, clubId)
    const preservedRecords = await preserveAttendanceAndDeleteMember(id, storageKey)
    setAttendanceRecords(preservedRecords)
    setMembers((m) => m.filter((x) => x.id !== id))
    setPayments((p) => p.filter((x) => x.memberId !== id))
    setFines((f) => f.filter((x) => x.memberId !== id))
    logActivity(`멤버 제명 · ${target?.name || ''}`)
    pushToast(`${target?.name || '멤버'} 제명을 완료했습니다.`, 'danger')
    if (target?.accountId === account.id) await refreshUser()
  }, [members, flashSaving, logActivity, pushToast, storageKey, isPresident, clubId, account.id, refreshUser])

  // ---------- Last month carry-over ----------
  // Club-level: add last month's leftover balance into this month's total budget.
  const setCarriedForward = useCallback(async (monthId, amount) => {
    requirePresident(isPresident)
    flashSaving()
    const value = Number(amount) || 0
    setMonths((list) => {
      const existing = list.find((m) => m.id === monthId)
      const base = existing || { id: monthId, createdAt: Date.now() }
      const updated = { ...base, carriedForward: value }
      put(STORES.months, updated, storageKey)
      const others = list.filter((m) => m.id !== monthId)
      return [...others, updated]
    })
    logActivity(value > 0 ? `지난달 잔액 ${value}원을 이번 달에 더함` : '지난달 이월 금액 지움')
    pushToast(value > 0 ? '지난달 잔액을 이번 달에 더했습니다.' : '이월 금액을 지웠습니다.')
  }, [flashSaving, logActivity, pushToast, storageKey, isPresident])

  // Member-level: record what a member still owed from last month, kept
  // separate from this month's own fee so it never changes this month's
  // paid/partial/unpaid status — purely a carried-over note.
  const setPendingFromLastMonth = useCallback(async (monthId, memberId, amount) => {
    requirePresident(isPresident)
    flashSaving()
    const value = Number(amount) || 0
    setPayments((list) => {
      const existing = list.find((p) => p.monthId === monthId && p.memberId === memberId)
      const member = members.find((m) => m.id === memberId)
      const base = existing || {
        id: uid('pay'), monthId, memberId,
        defaultFee: member?.defaultFee || 0, amountPaid: 0, status: 'unpaid', updatedAt: Date.now(),
      }
      const merged = { ...base, pendingFromLastMonth: value, updatedAt: Date.now() }
      put(STORES.payments, merged, storageKey)
      const others = list.filter((p) => !(p.monthId === monthId && p.memberId === memberId))
      return [...others, merged]
    })
    const member = members.find((m) => m.id === memberId)
    logActivity(`지난달 미납액 기록 · ${member?.name || '멤버'}`)
  }, [members, flashSaving, logActivity, storageKey, isPresident])

  const applyFineChanges = useCallback((changes) => {
    if (!changes.length) return
    const changedIds = new Set(changes.map(({ id }) => id))
    setFines((current) => [...current.filter(({ id }) => !changedIds.has(id)), ...changes.flatMap(({ fine }) => fine ? [fine] : [])])
  }, [])

  const recordAttendance = useCallback(async (date, entries, existing) => {
    requirePresident(isPresident)
    const { record, changes } = await saveAttendance(date, entries, existing, storageKey)
    setAttendanceRecords((current) => [...current.filter((item) => item.date !== date), record])
    applyFineChanges(changes)
    return record
  }, [applyFineChanges, storageKey, isPresident])

  const removeAttendance = useCallback(async (date) => {
    requirePresident(isPresident)
    const changes = await deleteAttendance(date, storageKey)
    setAttendanceRecords((current) => current.filter((item) => item.date !== date))
    applyFineChanges(changes)
  }, [applyFineChanges, storageKey, isPresident])

  const updateFineSettings = useCallback(async (settings) => {
    requirePresident(isPresident)
    await saveFineSettings(settings, storageKey)
    setFineSettings(settings)
  }, [storageKey, isPresident])

  // ---------- Fines ----------
  const saveFines = useCallback(async (data, existingIds = []) => {
    requirePresident(isPresident)
    const records = await saveFineBatch(data, existingIds, storageKey)
    const replaced = new Set(existingIds)
    setFines((current) => [...current.filter(({ id }) => !replaced.has(id)), ...records])
    if (!existingIds.length) logActivity(`벌금 등록 · ${data.reason.trim()} · ${records.length}명`)
    pushToast(existingIds.length ? '벌금을 수정했습니다.' : '벌금을 추가했습니다.')
  }, [logActivity, pushToast, storageKey, isPresident])

  const updateFine = useCallback(async (id, patch) => {
    requirePresident(isPresident)
    flashSaving()
    const db = await getDB(storageKey)
    const tx = db.transaction(STORES.fines, 'readwrite')
    const fine = await tx.store.get(id)
    if (!fine) return
    const changes = fine.source === 'attendance' ? { status: patch.status ?? fine.status, datePaid: patch.datePaid ?? fine.datePaid } : patch
    const updated = { ...fine, ...changes }
    await Promise.all([tx.store.put(updated), tx.done])
    setFines((list) => list.map((entry) => entry.id === id ? updated : entry))
  }, [flashSaving, storageKey, isPresident])

  const deleteFines = useCallback(async (ids) => {
    requirePresident(isPresident)
    await deleteFineBatch(ids, storageKey)
    const removed = new Set(ids)
    setFines((current) => current.filter(({ id }) => !removed.has(id)))
    pushToast('벌금 기록을 삭제했습니다.', 'danger')
  }, [pushToast, storageKey, isPresident])

  // ---------- Expenses ----------
  const addExpense = useCallback(async (data) => {
    requirePresident(isPresident)
    flashSaving()
    const monthId = (data.date || new Date().toISOString().slice(0, 10)).slice(0, 7)
    const expense = {
      id: uid('exp'),
      monthId,
      title: data.title,
      amount: Number(data.amount) || 0,
      date: data.date || new Date().toISOString().slice(0, 10),
      description: data.description || '',
      createdAt: Date.now(),
    }
    await put(STORES.expenses, expense, storageKey)
    setExpenses((e) => [...e, expense])
    logActivity(`지출 기록 · ${expense.title} ${expense.amount}원`)
    pushToast('지출을 추가했습니다.')
    return expense
  }, [flashSaving, logActivity, pushToast, storageKey, isPresident])

  const updateExpense = useCallback(async (id, patch) => {
    requirePresident(isPresident)
    flashSaving()
    setExpenses((list) => {
      const updated = list.map((e) => (e.id === id ? { ...e, ...patch, monthId: (patch.date || e.date).slice(0, 7) } : e))
      put(STORES.expenses, updated.find((e) => e.id === id), storageKey)
      return updated
    })
  }, [flashSaving, storageKey, isPresident])

  const deleteExpense = useCallback(async (id) => {
    requirePresident(isPresident)
    flashSaving()
    const target = expenses.find((e) => e.id === id)
    setLastDeleted({ type: 'expense', data: target })
    await remove(STORES.expenses, id, storageKey)
    setExpenses((e) => e.filter((x) => x.id !== id))
    pushToast('지출을 삭제했습니다.', 'danger')
  }, [expenses, flashSaving, pushToast, storageKey, isPresident])

  // ---------- Undo ----------
  const undoLastDelete = useCallback(async () => {
    requirePresident(isPresident)
    if (!lastDeleted) return
    flashSaving()
    const { type, data } = lastDeleted
    if (!data) return
    if (type === 'expense') { await put(STORES.expenses, data, storageKey); setExpenses((e) => [...e, data]) }
    setLastDeleted(null)
    pushToast('되돌렸습니다.')
  }, [lastDeleted, flashSaving, pushToast, storageKey, isPresident])

  // 동아리 홍보 정보 저장
  // 1) 이 브라우저(IndexedDB)에 사진·SNS 등 전체 홍보 정보를 저장하고
  // 2) 학생 화면에 보이는 칸(소개, 장소, 분과, 모집 기간, 지원 링크)은 MockAPI clubs 에도 저장한다
  //    -> 전체 동아리 목록의 모집 배지(D-day)와 동아리 페이지가 바로 바뀐다 (사진은 용량이 커서 제외)
  const updateClubProfile = useCallback(async (profile) => {
    requirePresident(isPresident)
    const saved = await saveClubProfile(profile, club, storageKey)
    await updateClub(clubId, {
      intro: saved.tagline || '',
      description: saved.description || '',
      place: saved.roomLocation || '',
      category: (saved.division || '').replace(/분과$/, '') || club.category,
      applyUrl: saved.joinUrl || '',
      recruitStart: saved.recruitmentStart || '',
      recruitEnd: saved.recruitmentEnd || '',
    })
    setClubProfile(saved)
    pushToast('동아리 홍보 정보를 저장했습니다. 학생 화면에도 반영됩니다.')
  }, [pushToast, storageKey, isPresident, club, clubId])

  // ---------- Backup ----------
  const exportBackup = useCallback(async () => {
    requirePresident(isPresident)
    return exportAllData(storageKey)
  }, [storageKey, isPresident])

  const importBackup = useCallback(async (data) => {
    requirePresident(isPresident)
    await importAllData(data, storageKey)
    const { members: m, months: mo } = await loadClubMembersAndMonths(roster, storageKey)
    const pay = await getAll(STORES.payments, storageKey)
    const fi = await getAll(STORES.fines, storageKey)
    const ex = await getAll(STORES.expenses, storageKey)
    setClubProfile(await loadClubProfile(club, storageKey))
    const db = await getDB(storageKey)
    setSemesterOverrides((await db.get(STORES.meta, 'semesterOverrides'))?.value ?? {})
    setAttendanceRecords(await getAll(STORES.attendance, storageKey))
    setFineSettings(await loadFineSettings(storageKey))
    setMembers(m); setMonths(mo); setPayments(pay); setFines(fi); setExpenses(ex)
    pushToast('백업을 복원했습니다.')
  }, [pushToast, storageKey, isPresident, club, roster])

  const ownMember = members.find(({ accountId }) => accountId === account.id)
  const visibleFines = useMemo(
    () => isPresident ? fines : fines.filter(({ memberId }) => memberId === ownMember?.id),
    [isPresident, fines, ownMember],
  )

  const value = useMemo(() => ({
    clubId, storageKey, isPresident, actor, ownMember,
    loading, loadError, members, months, payments, fines: visibleFines, expenses, activity, clubProfile, updateClubProfile,
    saveStatus, toasts, lastDeleted,
    addMember, addAccountMember, updateMember, deleteMember, setSemesterDues, schedule, updateSemesterReset,
    setCarriedForward, setPendingFromLastMonth,
    saveFines, updateFine, deleteFines, attendanceRecords, recordAttendance, removeAttendance, fineSettings, updateFineSettings,
    addExpense, updateExpense, deleteExpense,
    undoLastDelete, exportBackup, importBackup, pushToast,
  }), [clubId, storageKey, isPresident, actor, ownMember, loading, loadError, members, months, payments, visibleFines, expenses, activity, clubProfile, updateClubProfile, saveStatus, toasts, lastDeleted,
    addMember, addAccountMember, updateMember, deleteMember, setSemesterDues, schedule, updateSemesterReset, setCarriedForward, setPendingFromLastMonth,
    saveFines, updateFine, deleteFines, attendanceRecords, recordAttendance, removeAttendance, fineSettings, updateFineSettings,
    addExpense, updateExpense, deleteExpense, undoLastDelete, exportBackup, importBackup, pushToast])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
