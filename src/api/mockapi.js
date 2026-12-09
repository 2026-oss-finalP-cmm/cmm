// 동아리 플랫폼 데이터 함수 모음 (clubs · posts · users)
// MockAPI 리소스는 clubs, users 두 개만 쓴다 (활동 소식은 clubs 안의 posts 배열)
//
// - .env.local 에 VITE_API_BASE=https://xxxx.mockapi.io/api/v1 을 넣으면 MockAPI(REST API)를 씁니다.
// - 주소가 없으면 "샘플 모드": 같은 함수가 브라우저 localStorage 에 저장해서 똑같이 동작합니다.
//   (그래서 MockAPI 를 만들기 전에도 로그인·수정·소식 등록을 시연할 수 있습니다.)
//
// 화면 코드는 이 파일의 함수만 부르고, 데이터가 어디 있는지는 신경 쓰지 않습니다.
import { SAMPLE_CLUBS } from '../data/sampleClubs'
import { SAMPLE_USERS } from '../data/sampleUsers'
import { clubRole } from '../features/management/clubAccess'

const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '')
export const isUsingSample = !BASE

// ---------------------------------------------------------------------------
// 1) MockAPI 요청 (fetch)
// ---------------------------------------------------------------------------
async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  // MockAPI 는 검색 결과가 없을 때 404 + "Not found" 를 돌려줍니다 → 빈 배열로 처리
  if (res.status === 404 && (!options.method || options.method === 'GET') && path.includes('?')) return []
  if (!res.ok) throw new Error(`요청 실패 (${res.status})`)
  return res.json()
}

// ---------------------------------------------------------------------------
// 2) 샘플 모드: localStorage 에 { clubs, posts, users } 를 저장
// ---------------------------------------------------------------------------
const STORAGE_KEY = 'club-platform-sample-v6' // 샘플 구조가 바뀌면 숫자를 올려 새로 만듭니다

function buildSampleData() {
  const clubs = SAMPLE_CLUBS.map(({ posts: _posts, ...club }) => club)
  let n = 1
  const posts = SAMPLE_CLUBS.flatMap((club) =>
    (club.posts || []).map((p) => ({
      id: String(n++),
      clubId: club.id,
      title: p.title,
      content: p.content || '',
      date: p.date,
    }))
  )
  return { clubs, posts, users: SAMPLE_USERS }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved && saved.clubs && saved.posts && saved.users) return saved
  } catch {
    // 저장된 값이 깨졌으면 새로 만듭니다
  }
  const fresh = buildSampleData()
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
  return fresh
}

function save(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
// 실제 서버처럼 아주 짧게 기다렸다가 결과를 줍니다 (로딩 화면 확인용)
const wait = (v) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(v)), 150))

// 샘플 데이터를 처음 상태로 되돌립니다 (시연 전에 사용)
export function resetSampleData() {
  localStorage.removeItem(STORAGE_KEY)
  load()
}

// ---------------------------------------------------------------------------
// 3) 화면에서 쓰는 함수
// ---------------------------------------------------------------------------

// ----- clubs -----
export async function getClubs() {
  if (isUsingSample) return wait(load().clubs)
  return request('/clubs')
}

export async function getClub(id) {
  if (isUsingSample) {
    const club = load().clubs.find((c) => c.id === String(id))
    if (!club) throw new Error('동아리를 찾을 수 없습니다')
    return wait(club)
  }
  return request(`/clubs/${id}`)
}

export async function updateClub(id, data) {
  if (isUsingSample) {
    const db = load()
    const idx = db.clubs.findIndex((c) => c.id === String(id))
    if (idx < 0) throw new Error('동아리를 찾을 수 없습니다')
    db.clubs[idx] = { ...db.clubs[idx], ...data, id: String(id) }
    save(db)
    return wait(db.clubs[idx])
  }
  return request(`/clubs/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

// ----- posts (활동 소식) -----
// MockAPI 무료 플랜은 리소스를 2개(clubs, users)까지만 만들 수 있어서
// 활동 소식은 따로 posts 리소스를 만들지 않고 각 동아리(clubs)의 posts 배열 칸에 넣어 둔다.
//   clubs/35 = { name: '한방 스윙스', ..., posts: [{ id, title, content, date }, ...] }
// 화면에는 지금까지처럼 { id, clubId, title, content, date } 모양으로 돌려준다.
// (샘플 모드는 localStorage 안에 posts 목록이 따로 있어서 예전 방식 그대로)
// clubId 를 주면 그 동아리 소식만, 안 주면 전체. 항상 최신순으로 돌려줍니다.
const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)

// 동아리 객체의 posts 배열 -> 화면용 소식 목록 (clubId 를 붙여 줌)
const postsOf = (club) => (club.posts || []).map((p) => ({ ...p, clubId: String(club.id) }))

// MockAPI 모드에서 소식 하나를 고칠 때: 그 소식이 들어 있는 동아리를 찾아
// posts 배열을 바꾼 뒤 동아리 전체를 PUT 으로 다시 저장한다
async function changeClubPosts(postId, change) {
  const clubs = await request('/clubs')
  const club = clubs.find((c) => (c.posts || []).some((p) => String(p.id) === String(postId)))
  if (!club) throw new Error('소식을 찾을 수 없습니다')
  const posts = change(club.posts || [])
  await request(`/clubs/${club.id}`, { method: 'PUT', body: JSON.stringify({ posts }) })
  return club
}

export async function getPosts(clubId) {
  let list
  if (isUsingSample) {
    list = load().posts.filter((p) => !clubId || p.clubId === String(clubId))
    list = await wait(list)
  } else if (clubId) {
    list = postsOf(await request(`/clubs/${clubId}`))
  } else {
    list = (await request('/clubs')).flatMap(postsOf)
  }
  return [...list].sort(byDateDesc)
}

export async function createPost(data) {
  const post = { clubId: String(data.clubId), title: data.title, content: data.content || '', date: data.date }
  if (isUsingSample) {
    const db = load()
    const created = { ...post, id: newId() }
    db.posts.push(created)
    save(db)
    return wait(created)
  }
  const club = await request(`/clubs/${post.clubId}`)
  const { clubId: _clubId, ...body } = post
  const created = { ...body, id: newId() }
  await request(`/clubs/${post.clubId}`, { method: 'PUT', body: JSON.stringify({ posts: [...(club.posts || []), created] }) })
  return { ...created, clubId: post.clubId }
}

export async function updatePost(id, data) {
  if (isUsingSample) {
    const db = load()
    const idx = db.posts.findIndex((p) => p.id === String(id))
    if (idx < 0) throw new Error('소식을 찾을 수 없습니다')
    db.posts[idx] = { ...db.posts[idx], ...data, id: String(id) }
    save(db)
    return wait(db.posts[idx])
  }
  const { clubId: _clubId, ...body } = data
  let updated
  const club = await changeClubPosts(id, (posts) => posts.map((p) => {
    if (String(p.id) !== String(id)) return p
    updated = { ...p, ...body, id: String(id) }
    return updated
  }))
  return { ...updated, clubId: String(club.id) }
}

export async function deletePost(id) {
  if (isUsingSample) {
    const db = load()
    db.posts = db.posts.filter((p) => p.id !== String(id))
    save(db)
    return wait({ id })
  }
  await changeClubPosts(id, (posts) => posts.filter((p) => String(p.id) !== String(id)))
  return { id }
}

// ----- 동아리별 공유 목록 (게시판 board, 일정 events) -----
// 무료 플랜은 리소스 2개뿐이라 게시판·일정도 posts처럼 동아리(clubs) 칸 안에 배열로 저장한다.
//   clubs/35 = { ..., board: [게시글...], events: [일정...] }
// 읽기: 동아리를 받아서 그 칸을 돌려줌 / 쓰기: 배열 전체를 바꿔 PUT
// (MockAPI 모드에서만 사용. 샘플 모드에서는 각 기능이 원래대로 IndexedDB에 저장)
export async function getClubList(clubId, field) {
  const club = await request(`/clubs/${clubId}`)
  return Array.isArray(club[field]) ? club[field] : []
}

// change(list) 가 새 배열을 돌려주면 저장한다. change 안에서 throw 하면 저장하지 않음
export async function changeClubList(clubId, field, change) {
  const list = await getClubList(clubId, field)
  const next = change(list)
  await request(`/clubs/${clubId}`, { method: 'PUT', body: JSON.stringify({ [field]: next }) })
  return next
}

// ----- users (학생·회장 계정) -----
export async function getUsers() {
  if (isUsingSample) return wait(load().users)
  return request('/users')
}

export async function getClubRoster(clubId) {
  const users = await getUsers()
  return users.flatMap((user) => {
    const role = clubRole(user, clubId)
    return role ? [{ id: String(user.id), name: user.name, role }] : []
  })
}

// 회장이 학번으로 부원 등록: 그 학생 계정의 clubIds 에 이 동아리를 넣고 역할을 member 로 둔다
// 반환: 등록된 계정 { id, name, studentId }
export async function addClubMembership(studentId, clubId) {
  const users = await getUsers()
  const user = users.find((u) => String(u.studentId) === String(studentId).trim())
  if (!user) throw new Error('가입되지 않은 학번입니다. 학생이 먼저 회원가입을 해야 합니다')
  const clubIds = (user.clubIds ?? []).map(String)
  if (clubIds.includes(String(clubId))) throw new Error('이미 이 동아리 부원입니다')
  const clubRoles = { ...user.clubRoles, [clubId]: 'member' }
  await updateUser(user.id, { clubIds: [...clubIds, String(clubId)], clubRoles })
  return { id: String(user.id), name: user.name, studentId: String(user.studentId) }
}

export async function removeClubMembership(userId, clubId) {
  const user = await getUser(userId)
  const clubIds = (user.clubIds ?? []).map(String)
  const clubRoles = { ...user.clubRoles }
  for (const id of clubIds) {
    if (id !== String(clubId)) clubRoles[id] = clubRole(user, id)
  }
  delete clubRoles[clubId]
  return updateUser(userId, { clubIds: clubIds.filter((id) => id !== String(clubId)), clubRoles })
}

export async function getUser(id) {
  if (isUsingSample) {
    const user = load().users.find((u) => u.id === String(id))
    if (!user) throw new Error('사용자를 찾을 수 없습니다')
    return wait(user)
  }
  return request(`/users/${id}`)
}

export async function updateUser(id, data) {
  if (isUsingSample) {
    const db = load()
    const idx = db.users.findIndex((u) => u.id === String(id))
    if (idx < 0) throw new Error('사용자를 찾을 수 없습니다')
    db.users[idx] = { ...db.users[idx], ...data, id: String(id) }
    save(db)
    return wait(db.users[idx])
  }
  return request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) })
}

// 회원가입: 학번이 겹치지 않으면 학생 계정을 만듭니다.
export async function createUser({ studentId, name, password }) {
  const users = await getUsers()
  if (users.some((u) => String(u.studentId) === String(studentId))) {
    throw new Error('이미 가입된 학번입니다')
  }
  const user = { studentId: String(studentId), name, password, role: 'student', clubIds: [] }
  if (isUsingSample) {
    const db = load()
    const created = { ...user, id: newId() }
    db.users.push(created)
    save(db)
    return wait(created)
  }
  return request('/users', { method: 'POST', body: JSON.stringify(user) })
}

// 시연용 간단 로그인: 학번·비밀번호가 같은 계정을 찾습니다. (진짜 인증 아님)
export async function login(studentId, password) {
  const users = await getUsers()
  const user = users.find((u) => String(u.studentId) === String(studentId).trim())
  if (!user) throw new Error('가입되지 않은 학번입니다. 회원가입을 먼저 해 주세요')
  if (String(user.password) !== String(password)) throw new Error('비밀번호가 맞지 않습니다')
  const { password: _pw, ...safeUser } = user
  return { ...safeUser, clubIds: (safeUser.clubIds || []).map(String) }
}
