import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { describeWeather, fetchCityWeather, type WeatherData, type WeatherIconKind } from '../lib/weather'

function WeatherGlyph({ kind, size = 28 }: { kind: WeatherIconKind; size?: number }) {
  const props = { size, strokeWidth: 1.6, 'aria-hidden': true as const }
  if (kind === 'sun') return <Sun {...props} />
  if (kind === 'partly') return <CloudSun {...props} />
  if (kind === 'rain') return <CloudRain {...props} />
  if (kind === 'drizzle') return <CloudDrizzle {...props} />
  if (kind === 'snow') return <CloudSnow {...props} />
  if (kind === 'storm') return <CloudLightning {...props} />
  if (kind === 'fog') return <CloudFog {...props} />
  return <Cloud {...props} />
}

function formatDay(date: string) {
  return new Intl.DateTimeFormat('zh-CN', { weekday: 'short', month: 'numeric', day: 'numeric' }).format(
    new Date(`${date}T12:00:00`),
  )
}

function formatTime(date: string) {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' }).format(new Date(date))
}

export default function CityWeather({ cityId }: { cityId: string }) {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    fetchCityWeather(cityId, controller.signal)
      .then(setWeather)
      .catch((reason: Error) => {
        if (reason.name !== 'AbortError') setError(reason.message || '天气暂时不可用')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [cityId, reloadToken])

  if (loading) {
    return (
      <section className="city-weather weather-loading" aria-label="正在加载实时天气">
        <span className="weather-kicker">LIVE WEATHER</span>
        <div className="weather-skeleton"><i /><i /><i /><i /></div>
      </section>
    )
  }

  if (error || !weather) {
    return (
      <section className="city-weather weather-error" aria-label="实时天气暂时不可用">
        <div>
          <span className="weather-kicker">LIVE WEATHER</span>
          <p>{error || '天气服务暂时不可用，不影响其他旅行推荐。'}</p>
        </div>
        <button type="button" onClick={() => setReloadToken((value) => value + 1)}>
          <RefreshCw size={14} /> 重试
        </button>
      </section>
    )
  }

  const current = describeWeather(weather.current.weatherCode)

  return (
    <section className="city-weather" aria-label="实时天气与五日预报">
      <div className="weather-current">
        <span className="weather-kicker">LIVE WEATHER · OPEN-METEO</span>
        <div className="weather-main">
          <span className="weather-icon"><WeatherGlyph kind={current.icon} size={34} /></span>
          <div>
            <strong>{Math.round(weather.current.temperature)}°</strong>
            <span>{current.label} · 体感 {Math.round(weather.current.apparentTemperature)}°</span>
          </div>
        </div>
        <div className="weather-metrics">
          <span><Droplets size={14} /> 湿度 {weather.current.humidity}%</span>
          <span><Wind size={14} /> 风速 {weather.current.windSpeed} km/h</span>
          <span><CloudRain size={14} /> 降水 {weather.current.precipitation} mm</span>
        </div>
      </div>

      <div className="weather-forecast">
        <div className="weather-forecast-head">
          <span>未来 5 天</span>
          <small>更新于 {formatTime(weather.updatedAt)}</small>
        </div>
        <div className="weather-days">
          {weather.daily.map((day) => {
            const condition = describeWeather(day.weatherCode)
            return (
              <div className="weather-day" key={day.date}>
                <span>{formatDay(day.date)}</span>
                <WeatherGlyph kind={condition.icon} size={21} />
                <strong>{Math.round(day.maxTemperature)}°</strong>
                <small>{Math.round(day.minTemperature)}° · 雨 {day.precipitationProbability}%</small>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
