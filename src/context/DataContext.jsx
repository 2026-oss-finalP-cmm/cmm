import { addDays, startOfDay } from 'date-fns'
import { semesterSchedule } from '../utils/semester'
import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { getAll, getDB, put, remove, exportAllData, importAllData, STORES } from '../db/db'
import { createMember, saveMemberChanges, saveSemesterDues } from '../db/memberRepository'
import { buildSeedMembers } from '../db/seed'
import { uid } from '../utils/format'
import { currentMonthId } from '../utils/month'
import { loadClubProfile, saveClubProfile } from '../features/promotion/clubProfile'
import { deleteAttendance, preserveAttendanceAndDeleteMember, saveAttendance } from '../features/attendance/attendanceRepository'

import { defaultFineSettings, loadFineSettings, saveFineSettings } from '../features/fines/fineSettings'

import { deleteFineBatch, saveFineBatch } from '../features/fines/fineRecords'

const DataContext = createContext(null)

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside DataProvider')
  return ctx
}

export function DataProvider({ children }) {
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
    await put(STORES.activity, entry)
  }, [])

  const ensureCurrentMonth = useCallback(async (monthList) => {
    const mid = currentMonthId()
    if (monthList.some((month) => month.id === mid)) return monthList
    const month = { id: mid, createdAt: Date.now() }
    await put(STORES.months, month)
    return [...monthList, month]
  }, [])

  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        let m = await getAll(STORES.members)
        let mo = await getAll(STORES.months)
        let pay = await getAll(STORES.payments)
        let fi = await getAll(STORES.fines)
        const ex = await getAll(STORES.expenses)
        const act = await getAll(STORES.activity)
        const profile = await loadClubProfile()
        const attendance = await getAll(STORES.attendance)
        const settings = await loadFineSettings()
        const db = await getDB()
        const semesterSettings = await db.get(STORES.meta, 'semesterOverrides')

        if (m.length === 0 && mo.length === 0) {
          m = buildSeedMembers()
          for (const mem of m) await put(STORES.members, mem)
          mo = await ensureCurrentMonth(mo)
        } else {
          // Self-heal: earlier versions of the app deleted a member but left their
          // payments/fines behind, which kept inflating member counts and totals
          // in Reports. Prune anything still pointing at a member that's gone.
          const memberIds = new Set(m.map((mem) => mem.id))
          const orphanPayments = pay.filter((p) => !memberIds.has(p.memberId))
          const orphanFines = fi.filter((f) => !memberIds.has(f.memberId))
          if (orphanPayments.length || orphanFines.length) {
            for (const p of orphanPayments) await remove(STORES.payments, p.id)
            for (const f of orphanFines) await remove(STORES.fines, f.id)
            pay = pay.filter((p) => memberIds.has(p.memberId))
            fi = fi.filter((f) => memberIds.has(f.memberId))
          }

          mo = await ensureCurrentMonth(mo)
        }

        if (cancelled) return
        setSemesterOverrides(semesterSettings?.value ?? {})
        setClubProfile(profile)
        setMembers(m)
        setMonths(mo)
        setPayments(pay)
        setAttendanceRecords(attendance)
        setFineSettings(settings)
        setFines(fi)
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
  }, [ensureCurrentMonth])

  // ---------- Members ----------
  const addMember = useCallback(async (data) => {
    flashSaving()
    const member = await createMember(data, schedule.current.id)
    setMembers((list) => [...list, member])
    logActivity(`Added member ${member.name}`)
    pushToast(`${member.name} added`)
    return member
  }, [flashSaving, logActivity, pushToast, schedule.current.id])

  const updateMember = useCallback(async (id, patch) => {
    flashSaving()
    const updated = await saveMemberChanges(id, patch)
    setMembers((list) => list.map((member) => member.id === id ? updated : member))
    logActivity(`Updated member details`)
  }, [flashSaving, logActivity])

  const updateSemesterReset = useCallback(async (date, semesterId) => {
    const db = await getDB()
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
  }, [])

  const setSemesterDues = useCallback(async (id, semesterId, status) => {
    const updated = await saveSemesterDues(id, semesterId, status)
    setMembers((list) => list.map((member) => member.id === id ? updated : member))
  }, [])

  const deleteMember = useCallback(async (id) => {
    flashSaving()
    const target = members.find((m) => m.id === id)
    const preservedRecords = await preserveAttendanceAndDeleteMember(id)
    setAttendanceRecords(preservedRecords)
    setMembers((m) => m.filter((x) => x.id !== id))
    setPayments((p) => p.filter((x) => x.memberId !== id))
    setFines((f) => f.filter((x) => x.memberId !== id))
    logActivity(`Deleted member ${target?.name || ''}`)
    pushToast(`${target?.name || '멤버'} 제명을 완료했습니다.`, 'danger')
  }, [members, flashSaving, logActivity, pushToast])

  // ---------- Last month carry-over ----------
  // Club-level: add last month's leftover balance into this month's total budget.
  const setCarriedForward = useCallback(async (monthId, amount) => {
    flashSaving()
    const value = Number(amount) || 0
    setMonths((list) => {
      const existing = list.find((m) => m.id === monthId)
      const base = existing || { id: monthId, createdAt: Date.now() }
      const updated = { ...base, carriedForward: value }
      put(STORES.months, updated)
      const others = list.filter((m) => m.id !== monthId)
      return [...others, updated]
    })
    logActivity(value > 0 ? `Added ${value} carried forward from last month to this month's total` : `Cleared last month's carried-forward amount`)
    pushToast(value > 0 ? "Last month's balance added to this month" : 'Carried-forward amount cleared')
  }, [flashSaving, logActivity, pushToast])

  // Member-level: record what a member still owed from last month, kept
  // separate from this month's own fee so it never changes this month's
  // paid/partial/unpaid status — purely a carried-over note.
  const setPendingFromLastMonth = useCallback(async (monthId, memberId, amount) => {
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
      put(STORES.payments, merged)
      const others = list.filter((p) => !(p.monthId === monthId && p.memberId === memberId))
      return [...others, merged]
    })
    const member = members.find((m) => m.id === memberId)
    logActivity(`Recorded last month's pending amount for ${member?.name || 'a member'}`)
  }, [members, flashSaving, logActivity])

  const applyFineChanges = useCallback((changes) => {
    if (!changes.length) return
    const changedIds = new Set(changes.map(({ id }) => id))
    setFines((current) => [...current.filter(({ id }) => !changedIds.has(id)), ...changes.flatMap(({ fine }) => fine ? [fine] : [])])
  }, [])

  const recordAttendance = useCallback(async (date, entries, existing) => {
    const { record, changes } = await saveAttendance(date, entries, existing)
    setAttendanceRecords((current) => [...current.filter((item) => item.date !== date), record])
    applyFineChanges(changes)
    return record
  }, [applyFineChanges])

  const removeAttendance = useCallback(async (date) => {
    const changes = await deleteAttendance(date)
    setAttendanceRecords((current) => current.filter((item) => item.date !== date))
    applyFineChanges(changes)
  }, [applyFineChanges])

  const updateFineSettings = useCallback(async (settings) => {
    await saveFineSettings(settings)
    setFineSettings(settings)
  }, [])

  // ---------- Fines ----------
  const saveFines = useCallback(async (data, existingIds = []) => {
    const records = await saveFineBatch(data, existingIds)
    const replaced = new Set(existingIds)
    setFines((current) => [...current.filter(({ id }) => !replaced.has(id)), ...records])
    if (!existingIds.length) logActivity(`벌금 등록 · ${data.reason.trim()} · ${records.length}명`)
    pushToast(existingIds.length ? '벌금을 수정했습니다.' : '벌금을 추가했습니다.')
  }, [logActivity, pushToast])

  const updateFine = useCallback(async (id, patch) => {
    flashSaving()
    const db = await getDB()
    const tx = db.transaction(STORES.fines, 'readwrite')
    const fine = await tx.store.get(id)
    if (!fine) return
    const changes = fine.source === 'attendance' ? { status: patch.status ?? fine.status, datePaid: patch.datePaid ?? fine.datePaid } : patch
    const updated = { ...fine, ...changes }
    await Promise.all([tx.store.put(updated), tx.done])
    setFines((list) => list.map((entry) => entry.id === id ? updated : entry))
  }, [flashSaving])

  const deleteFines = useCallback(async (ids) => {
    await deleteFineBatch(ids)
    const removed = new Set(ids)
    setFines((current) => current.filter(({ id }) => !removed.has(id)))
    pushToast('벌금 기록을 삭제했습니다.', 'danger')
  }, [pushToast])

  // ---------- Expenses ----------
  const addExpense = useCallback(async (data) => {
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
    await put(STORES.expenses, expense)
    setExpenses((e) => [...e, expense])
    logActivity(`Expense "${expense.title}" of ${expense.amount} recorded`)
    pushToast('Expense added')
    return expense
  }, [flashSaving, logActivity, pushToast])

  const updateExpense = useCallback(async (id, patch) => {
    flashSaving()
    setExpenses((list) => {
      const updated = list.map((e) => (e.id === id ? { ...e, ...patch, monthId: (patch.date || e.date).slice(0, 7) } : e))
      put(STORES.expenses, updated.find((e) => e.id === id))
      return updated
    })
  }, [flashSaving])

  const deleteExpense = useCallback(async (id) => {
    flashSaving()
    const target = expenses.find((e) => e.id === id)
    setLastDeleted({ type: 'expense', data: target })
    await remove(STORES.expenses, id)
    setExpenses((e) => e.filter((x) => x.id !== id))
    pushToast('Expense deleted', 'danger')
  }, [expenses, flashSaving, pushToast])

  // ---------- Undo ----------
  const undoLastDelete = useCallback(async () => {
    if (!lastDeleted) return
    flashSaving()
    const { type, data } = lastDeleted
    if (!data) return
    if (type === 'expense') { await put(STORES.expenses, data); setExpenses((e) => [...e, data]) }
    setLastDeleted(null)
    pushToast('Restored')
  }, [lastDeleted, flashSaving, pushToast])

  const updateClubProfile = useCallback(async (profile) => {
    setClubProfile(await saveClubProfile(profile))
    pushToast('동아리 홍보 정보를 저장했습니다.')
  }, [pushToast])

  // ---------- Backup ----------
  const exportBackup = useCallback(async () => {
    return exportAllData()
  }, [])

  const importBackup = useCallback(async (data) => {
    await importAllData(data)
    const m = await getAll(STORES.members)
    const mo = await getAll(STORES.months)
    const pay = await getAll(STORES.payments)
    const fi = await getAll(STORES.fines)
    const ex = await getAll(STORES.expenses)
    setClubProfile(await loadClubProfile())
    const db = await getDB()
    setSemesterOverrides((await db.get(STORES.meta, 'semesterOverrides'))?.value ?? {})
    setAttendanceRecords(await getAll(STORES.attendance))
    setFineSettings(await loadFineSettings())
    setMembers(m); setMonths(mo); setPayments(pay); setFines(fi); setExpenses(ex)
    pushToast('Backup restored')
  }, [pushToast])

  const value = useMemo(() => ({
    loading, loadError, members, months, payments, fines, expenses, activity, clubProfile, updateClubProfile,
    saveStatus, toasts, lastDeleted,
    addMember, updateMember, deleteMember, setSemesterDues, schedule, updateSemesterReset,
    setCarriedForward, setPendingFromLastMonth,
    saveFines, updateFine, deleteFines, attendanceRecords, recordAttendance, removeAttendance, fineSettings, updateFineSettings,
    addExpense, updateExpense, deleteExpense,
    undoLastDelete, exportBackup, importBackup, pushToast,
  }), [loading, loadError, members, months, payments, fines, expenses, activity, clubProfile, updateClubProfile, saveStatus, toasts, lastDeleted,
    addMember, updateMember, deleteMember, setSemesterDues, schedule, updateSemesterReset, setCarriedForward, setPendingFromLastMonth,
    saveFines, updateFine, deleteFines, attendanceRecords, recordAttendance, removeAttendance, fineSettings, updateFineSettings,
    addExpense, updateExpense, deleteExpense, undoLastDelete, exportBackup, importBackup, pushToast])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
