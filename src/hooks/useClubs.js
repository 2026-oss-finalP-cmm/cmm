import { useCallback, useEffect, useState } from 'react'
import { getClubs, getPosts } from '../api/mockapi'

// 동아리 목록 + 각 동아리의 소식(최신순)을 한 번에 불러오는 훅
// 반환: { clubs, loading, error, reload }  (clubs[i].posts 에 소식 배열이 붙어 있음)
// 동작 순서
//   1) 처음 마운트될 때 useEffect가 reload()를 한 번 실행
//   2) getClubs()와 getPosts()를 Promise.all로 동시에 요청 (하나씩 기다리지 않아서 빠름)
//   3) 소식을 clubId로 나눠서 각 동아리 객체에 posts로 붙여 state에 저장
//   4) 실패하면 error에 메시지를 넣고, 화면의 [다시 시도] 버튼이 reload()를 다시 부른다
export default function useClubs() {
  const [clubs, setClubs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // useCallback으로 함수 주소를 고정해야 아래 useEffect가 무한 반복되지 않는다
  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [clubList, posts] = await Promise.all([getClubs(), getPosts()])
      // MockAPI는 id를 문자열, 샘플은 숫자로 줄 수 있어서 String()으로 맞춰 비교
      setClubs(clubList.map((c) => ({ ...c, posts: posts.filter((p) => String(p.clubId) === String(c.id)) })))
    } catch (err) {
      setError(err.message || '동아리 목록을 불러오지 못했습니다')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { reload() }, [reload])

  return { clubs, loading, error, reload }
}
