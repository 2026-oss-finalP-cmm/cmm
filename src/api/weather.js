// F2 Open API: Open-Meteo 날씨 예보 (키 필요 없음)
// 문서: https://open-meteo.com/en/docs
// 동아리 모임 장소 좌표(lat, lng)로 앞으로 7일 날씨를 가져옵니다.

// 좌표를 따로 안 넣은 동아리는 학교(한동대) 좌표를 씁니다.
export const CAMPUS = { lat: 36.1032, lng: 129.3888 }

export async function getWeeklyWeather(lat = CAMPUS.lat, lng = CAMPUS.lng) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lng,
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'Asia/Seoul',
    forecast_days: 7,
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!res.ok) throw new Error(`날씨 정보를 불러오지 못했습니다 (${res.status})`)
  const data = await res.json()
  const d = data.daily
  // 응답은 칸별 배열이라 날짜별 객체 배열로 바꿉니다.
  return d.time.map((date, i) => ({
    date,
    code: d.weather_code[i],
    max: Math.round(d.temperature_2m_max[i]),
    min: Math.round(d.temperature_2m_min[i]),
    rain: d.precipitation_probability_max[i],
  }))
}

// WMO 날씨 코드 -> 한국어
export function describeWeather(code) {
  if (code === 0) return '맑음'
  if (code <= 2) return '구름 조금'
  if (code === 3) return '흐림'
  if (code <= 48) return '안개'
  if (code <= 57) return '이슬비'
  if (code <= 67) return '비'
  if (code <= 77) return '눈'
  if (code <= 82) return '소나기'
  if (code <= 86) return '눈'
  return '뇌우'
}
