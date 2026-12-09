// MockAPI에 처음 데이터 넣기 (동아리 48개 + 시연용 계정 5개)
//
// 사용법 (프로젝트 폴더에서):
//   node scripts/seed-mockapi.mjs https://xxxxxxxxxxxx.mockapi.io/api/v1
//
// 하는 일
//   1) clubs, users 리소스가 있는지, 비어 있는지 확인 (데이터가 있으면 멈춤 -> 중복 방지)
//   2) scripts/mockapi-seed/clubs.json 의 동아리를 순서대로 POST
//      (활동 소식은 각 동아리의 posts 배열 안에 들어 있음)
//   3) MockAPI가 새로 붙여 준 동아리 id에 맞춰 계정의 clubIds를 바꾼 뒤 users.json 계정을 POST
//   4) 저장된 결과를 다시 읽어서 칸(필드)이 빠진 게 없는지 확인
import fs from 'node:fs'

const base = (process.argv[2] || '').replace(/\/+$/, '')
if (!/^https?:\/\//.test(base)) {
  console.error('MockAPI 주소를 넣어 주세요. 예) node scripts/seed-mockapi.mjs https://xxxx.mockapi.io/api/v1')
  process.exit(1)
}

const read = (name) => JSON.parse(fs.readFileSync(new URL(`./mockapi-seed/${name}`, import.meta.url), 'utf8'))
const clubs = read('clubs.json')
const users = read('users.json')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function api(path, options = {}) {
  // MockAPI가 너무 빠른 연속 요청을 거절할 때가 있어서 실패하면 잠깐 쉬고 3번까지 다시 시도
  for (let tryNo = 1; ; tryNo++) {
    const res = await fetch(base + path, { headers: { 'Content-Type': 'application/json' }, ...options })
    if (res.ok) return res.json()
    if (tryNo >= 3 || res.status === 404) {
      throw new Error(`${options.method || 'GET'} ${path} 실패 (${res.status}) ${await res.text()}`)
    }
    await sleep(1000 * tryNo)
  }
}

async function checkEmpty(resource) {
  let list
  try {
    list = await api(`/${resource}`)
  } catch (err) {
    throw new Error(`"${resource}" 리소스를 찾지 못했습니다. MockAPI에서 이름을 정확히 ${resource} 로 만들었는지 확인하세요.\n(${err.message})`)
  }
  if (list.length > 0) {
    throw new Error(`"${resource}" 에 이미 데이터가 ${list.length}개 있습니다. MockAPI 화면에서 모두 지운 뒤 다시 실행하세요.`)
  }
}

async function main() {
  await checkEmpty('clubs')
  await checkEmpty('users')

  // 동아리 넣기: 샘플 id -> MockAPI가 준 id 를 기록
  const idMap = {}
  for (const { id: sampleId, ...club } of clubs) {
    const created = await api('/clubs', { method: 'POST', body: JSON.stringify(club) })
    idMap[sampleId] = String(created.id)
    process.stdout.write(`\r동아리 ${Object.keys(idMap).length}/${clubs.length} ${club.name}            `)
    await sleep(150)
  }
  console.log()

  // 계정 넣기: 소속 동아리 id 를 실제 id 로 바꿔서
  for (const { id: _id, ...user } of users) {
    const clubIds = (user.clubIds || []).map((cid) => idMap[cid])
    await api('/users', { method: 'POST', body: JSON.stringify({ ...user, clubIds }) })
    console.log(`계정 ${user.studentId} ${user.name} (동아리 ${clubIds.join(', ') || '없음'})`)
    await sleep(150)
  }

  // 확인: MockAPI는 리소스에 없는 칸을 버릴 수 있어서 저장된 값을 다시 읽어 본다
  const savedClub = await api(`/clubs/${idMap[clubs[0].id]}`)
  const savedUser = (await api('/users'))[0]
  const missing = [
    ...Object.keys(clubs[0]).filter((k) => k !== 'id' && !(k in savedClub)).map((k) => `clubs.${k}`),
    ...Object.keys(users[0]).filter((k) => k !== 'id' && k !== 'clubRoles' && !(k in savedUser)).map((k) => `users.${k}`),
  ]
  if (missing.length) {
    console.log(`\n주의: 저장되지 않은 칸이 있습니다 -> ${missing.join(', ')}`)
    console.log('MockAPI 리소스 화면(Edit)에서 이 칸들을 추가하고, 데이터를 지운 뒤 다시 실행하세요.')
  } else {
    console.log(`\n완료: 동아리 ${clubs.length}개, 계정 ${users.length}개를 넣었습니다.`)
  }
}

// 오류가 나면 긴 오류 내용 대신 원인 한 줄만 보여 준다
main().catch((err) => {
  console.error('\n실패: ' + err.message)
  process.exit(1)
})
