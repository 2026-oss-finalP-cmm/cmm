import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { login as apiLogin, getUser, createUser } from '../api/mockapi'

// 로그인한 사용자(학생/회장)를 앱 전체에서 같이 쓰기 위한 Context
// user = { id, studentId, name, role: 'student' | 'admin', clubIds: [...] }
// 새로고침해도 로그인이 유지되도록 localStorage 에 저장합니다.
const AuthContext = createContext(null)
const KEY = 'club-platform-user'

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  // useState에 함수를 넘기면 처음 렌더 때 한 번만 localStorage를 읽는다
  const [user, setUser] = useState(readSaved)
  const sessionVersion = useRef(0)

  // state와 localStorage를 항상 같이 바꾸는 함수 (null이면 로그아웃)
  const keep = useCallback((u) => {
    sessionVersion.current += 1
    setUser(u)
    if (u) localStorage.setItem(KEY, JSON.stringify(u))
    else localStorage.removeItem(KEY)
  }, [])

  const login = useCallback(async (studentId, password) => {
    const u = await apiLogin(studentId, password)
    keep(u)
    return u
  }, [keep])

  // 회원가입 후 바로 로그인 상태로 만듭니다.
  const signup = useCallback(async (form) => {
    await createUser(form)
    return login(form.studentId, form.password)
  }, [login])

  const logout = useCallback(() => keep(null), [keep])

  // 회장이 부원 등록을 바꾸는 등 서버의 내 정보가 바뀌었을 때 다시 불러옵니다.
  const refreshUser = useCallback(async () => {
    // state 대신 localStorage를 읽어서 의존성이 없게 만든다 -> refreshUser 주소가 고정돼 useEffect 무한 반복 방지
    const current = readSaved()
    if (!current) return null
    const version = sessionVersion.current
    try {
      const fresh = await getUser(current.id)
      // 비밀번호는 브라우저에 저장하지 않도록 빼고, clubIds는 비교하기 쉽게 문자열로 통일
      const { password: _pw, ...safe } = fresh
      const next = { ...safe, clubIds: (safe.clubIds || []).map(String) }
      if (sessionVersion.current !== version) return readSaved()
      keep(next)
      return next
    } catch {
      // 네트워크 오류 등으로 실패하면 저장돼 있던 정보를 그대로 쓴다
      return readSaved()
    }
  }, [keep])

  // 앱을 열 때 저장된 로그인 정보를 서버(또는 샘플) 데이터로 한 번 새로 고칩니다.
  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  // value 객체를 useMemo로 묶어야 user가 바뀔 때만 이 Context를 쓰는 화면들이 다시 그려진다
  const value = useMemo(() => ({
    user,
    isAdmin: user?.role === 'admin',
    // 회장이 관리하는 동아리 (계정당 1개)
    managedClubId: user?.role === 'admin' ? user.clubIds?.[0] ?? null : null,
    // 동아리에 소속돼 있는지 (메뉴를 "동아리 관리" / "동아리 안내"로 나눌 때 사용)
    hasClubs: (user?.clubIds?.length ?? 0) > 0,
    login,
    signup,
    logout,
    refreshUser,
  }), [user, login, signup, logout, refreshUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
