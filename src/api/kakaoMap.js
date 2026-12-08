// 카카오맵 JavaScript SDK 불러오기 (Open API)
// - Kakao Developers 에서 앱을 만들고 "JavaScript 키"를 .env.local 의 VITE_KAKAO_MAP_KEY 에 넣습니다.
// - [앱 설정 > 플랫폼 > Web] 에 http://localhost:5173 과 Vercel 주소를 등록해야 지도가 뜹니다.
// - services 라이브러리로 주소 → 좌표 변환(Geocoder)을 합니다.
export const KAKAO_KEY = import.meta.env.VITE_KAKAO_MAP_KEY || ''

// SDK를 불러오는 중인 Promise를 저장해 두는 변수
// 여러 화면(또는 StrictMode의 두 번 실행)이 동시에 불러도 <script>는 한 번만 넣고 같은 Promise를 나눠 쓴다
let loading = null

export function loadKakaoMap() {
  if (!KAKAO_KEY) return Promise.reject(new Error('카카오맵 키(VITE_KAKAO_MAP_KEY)가 없습니다'))
  // 이미 다 불러와졌으면 바로 반환
  if (window.kakao?.maps?.services) return Promise.resolve(window.kakao)
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false&libraries=services`
      // autoload=false로 넣었기 때문에 스크립트가 받아진 뒤 kakao.maps.load()를 직접 불러야 지도 객체가 준비된다
      script.onload = () => window.kakao.maps.load(() => resolve(window.kakao))
      script.onerror = () => {
        loading = null // 실패하면 비워 둬서 다음에 다시 시도할 수 있게
        reject(new Error('카카오맵을 불러오지 못했습니다 (키·도메인 등록 확인)'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

// 주소 문자열 → { lat, lng }
export function addressToCoords(kakao, address) {
  return new Promise((resolve, reject) => {
    const geocoder = new kakao.maps.services.Geocoder()
    geocoder.addressSearch(address, (result, status) => {
      // 결과의 x가 경도(lng), y가 위도(lat)이고 문자열이라 숫자로 바꾼다
      if (status === kakao.maps.services.Status.OK && result[0]) {
        resolve({ lat: Number(result[0].y), lng: Number(result[0].x) })
      } else {
        reject(new Error('주소로 위치를 찾지 못했습니다'))
      }
    })
  })
}

// 키가 없어도 쓸 수 있는 카카오맵 링크 (새 창에서 주소 검색)
export const kakaoSearchLink = (address) => `https://map.kakao.com/link/search/${encodeURIComponent(address)}`
