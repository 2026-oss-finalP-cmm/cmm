import { useEffect, useRef, useState } from 'react'
import { listEvents, saveEvent } from './scheduleRepository'
import { useData } from '../../context/DataContext'

export default function useDashboardSchedule() {
  const { actor } = useData()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const pending = useRef(false)

  useEffect(() => {
    let cancelled = false
    listEvents(actor).then((entries) => {
      if (!cancelled) {
        // Keep any events saved while this list request was in flight.
        setEvents((current) => [...new Map([...entries, ...current].map((event) => [event.id, event])).values()])
        setLoading(false)
      }
    }).catch(() => {
      if (!cancelled) {
        setLoadError(true)
        setLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [actor, retryCount])

  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  function retry() {
    setLoadError(false)
    setLoading(true)
    setRetryCount((count) => count + 1)
  }

  async function addEvent(data) {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setSaveError('')
    try {
      const saved = await saveEvent(actor, data)
      setEvents((current) => [...current.filter(({ id }) => id !== saved.id), saved])
      return true
    } catch {
      setSaveError('일정을 저장하지 못했습니다. 다시 시도해 주세요.')
      return false
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return { events, loading, loadError, now, saving, saveError, setSaveError, retry, addEvent }
}
