import { useEffect, useState } from 'react'
import { getWeeklyWeather, describeWeather } from '../../api/weather'
import { parseDate } from '../../utils/recruit'

const DAYS = ['일', '월', '화', '수', '목', '금', '토'] // Date.getDay() 0~6 -> 요일 글자

// 활동 장소 주간 날씨 (Open-Meteo API, 키 필요 없음)
// getWeeklyWeather()가 API 응답(daily 배열들)을 [{date, code, max, min, rain}] 7일 목록으로 바꿔 준다
// 동아리에 좌표(lat/lng)가 없으면 undefined를 넘겨 학교 기본 좌표로 조회한다
// 날씨 코드(WMO code)는 describeWeather()가 '맑음', '비' 같은 한국어로 바꾼다
export default function WeatherCard({ lat, lng }) {
  const [days, setDays] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false // 좌표가 바뀌거나 화면을 떠나면 이전 응답은 버린다
    setLoading(true)
    setError('')
    getWeeklyWeather(lat || undefined, lng || undefined)
      .then((list) => { if (!cancelled) setDays(list) })
      .catch((err) => { if (!cancelled) setError(err.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [lat, lng])

  return (
    <section className="bg-white border border-gray-200 rounded-md">
      <h3 className="px-4 py-2.5 border-b border-hgu-gray bg-[#f8f7f5] font-semibold text-sm text-hgu-navy border-l-4 border-l-hgu-gold rounded-tl-md">
        이번 주 날씨 <span className="font-normal text-xs text-gray-400">Open-Meteo</span>
      </h3>
      <div className="p-4">
        {loading && <p className="text-sm text-gray-400">불러오는 중...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && (
          <table className="w-full text-sm">
            <tbody>
              {days.map((d, i) => (
                <tr key={d.date} className={`border-t border-gray-100 first:border-t-0 ${i === 0 ? 'font-semibold' : ''}`}>
                  <td className="py-1.5 text-gray-500 w-14">{i === 0 ? '오늘' : `${DAYS[parseDate(d.date).getDay()]} ${parseDate(d.date).getDate()}일`}</td>
                  <td className="py-1.5">{describeWeather(d.code)}</td>
                  <td className="py-1.5 text-right whitespace-nowrap">
                    <span className="text-red-500">{d.max}°</span> / <span className="text-hgu-blue">{d.min}°</span>
                  </td>
                  {/* 강수확률 50% 이상이면 파란 굵은 글씨로 강조 */}
                  <td className={`py-1.5 text-right w-12 ${d.rain >= 50 ? 'text-hgu-blue font-semibold' : 'text-gray-500'}`}>{d.rain ?? 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}
