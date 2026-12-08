import { useEffect, useRef, useState } from 'react'
import { KAKAO_KEY, loadKakaoMap, addressToCoords, kakaoSearchLink } from '../../api/kakaoMap'

// 동아리 활동 장소를 카카오맵에 표시
// 키(VITE_KAKAO_MAP_KEY)가 없으면 주소와 카카오맵 링크만 보여 준다
// 지도 그리는 순서
//   1) loadKakaoMap(): 카카오 SDK <script>를 한 번만 넣고 kakao.maps.load()가 끝날 때까지 기다림
//   2) addressToCoords(): Geocoder로 주소 -> 위도/경도 변환
//   3) mapRef가 가리키는 div에 Map 생성, 그 위치에 Marker와 InfoWindow(동아리 이름) 표시
// status 값에 따라 '불러오는 중' / 지도 / 오류 문구를 바꿔 보여 준다
export default function KakaoMap({ address, place, name }) {
  const mapRef = useRef(null) // 카카오 지도는 React가 아니라 실제 DOM에 그려야 해서 ref로 div를 넘긴다
  const [status, setStatus] = useState(KAKAO_KEY ? 'loading' : 'nokey') // loading | ready | error | nokey
  const [error, setError] = useState('')

  useEffect(() => {
    if (!KAKAO_KEY || !address) return
    // 다른 동아리 페이지로 빨리 넘어가면 이전 요청 결과가 늦게 도착할 수 있다
    // cleanup에서 cancelled=true로 바꿔 그 결과는 무시한다
    let cancelled = false
    setStatus('loading')
    loadKakaoMap()
      .then(async (kakao) => {
        const { lat, lng } = await addressToCoords(kakao, address)
        if (cancelled || !mapRef.current) return
        const center = new kakao.maps.LatLng(lat, lng)
        const map = new kakao.maps.Map(mapRef.current, { center, level: 3 })
        const marker = new kakao.maps.Marker({ position: center, map })
        // 마커 위 말풍선: 동아리 이름 (장소)
        const info = new kakao.maps.InfoWindow({
          content: `<div style="padding:5px 8px;font-size:12px;white-space:nowrap">${name} (${place || ''})</div>`,
        })
        info.open(map, marker)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message)
        setStatus('error')
      })
    return () => { cancelled = true }
  }, [address, place, name])

  return (
    <div>
      {status !== 'nokey' && (
        <div className="relative h-64 border border-gray-200 rounded-md overflow-hidden bg-gray-100">
          <div ref={mapRef} className="absolute inset-0" />
          {status === 'loading' && <p className="absolute inset-0 grid place-items-center text-sm text-gray-400">지도 불러오는 중...</p>}
          {status === 'error' && <p className="absolute inset-0 grid place-items-center text-sm text-red-600 px-4 text-center">{error}</p>}
        </div>
      )}
      {/* 지도가 없거나 실패해도 장소·주소는 항상 글로 보여 주고, 카카오맵 검색 링크를 단다 */}
      <table className="w-full text-sm mt-3">
        <tbody>
          <tr>
            <th className="py-1 pr-3 text-left font-normal text-gray-500 w-20">장소</th>
            <td className="py-1">{place || '-'}</td>
          </tr>
          <tr>
            <th className="py-1 pr-3 text-left font-normal text-gray-500">주소</th>
            <td className="py-1">
              {address || '-'}
              {address && (
                <a href={kakaoSearchLink(address)} target="_blank" rel="noreferrer" className="ml-2 text-hgu-blue underline text-xs">
                  카카오맵에서 보기
                </a>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      {status === 'nokey' && (
        <p className="mt-2 text-xs text-gray-400">* .env.local 에 VITE_KAKAO_MAP_KEY 를 넣으면 지도가 표시됩니다.</p>
      )}
    </div>
  )
}
