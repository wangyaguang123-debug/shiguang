export type WeatherIconKind = 'sun' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

export interface WeatherData {
  source: 'Open-Meteo'
  updatedAt: string
  timezone: string
  current: {
    time: string
    temperature: number
    apparentTemperature: number
    humidity: number
    precipitation: number
    weatherCode: number
    windSpeed: number
    isDay: boolean
  }
  daily: Array<{
    date: string
    weatherCode: number
    maxTemperature: number
    minTemperature: number
    precipitationProbability: number
  }>
}

const CITY_COORDINATES: Record<string, { latitude: number; longitude: number; timezone: string }> = {
  beijing: { latitude: 39.9042, longitude: 116.4074, timezone: 'Asia/Shanghai' },
  shanghai: { latitude: 31.2304, longitude: 121.4737, timezone: 'Asia/Shanghai' },
  chengdu: { latitude: 30.5728, longitude: 104.0668, timezone: 'Asia/Shanghai' },
  xian: { latitude: 34.3416, longitude: 108.9398, timezone: 'Asia/Shanghai' },
  hangzhou: { latitude: 30.2741, longitude: 120.1551, timezone: 'Asia/Shanghai' },
  chongqing: { latitude: 29.563, longitude: 106.5516, timezone: 'Asia/Shanghai' },
  guangzhou: { latitude: 23.1291, longitude: 113.2644, timezone: 'Asia/Shanghai' },
  nanjing: { latitude: 32.0603, longitude: 118.7969, timezone: 'Asia/Shanghai' },
}

export function getCityCoordinates(cityId: string) {
  return CITY_COORDINATES[cityId] ?? null
}

export function describeWeather(code: number): { label: string; icon: WeatherIconKind } {
  if (code === 0) return { label: '晴', icon: 'sun' }
  if (code === 1) return { label: '大部晴朗', icon: 'sun' }
  if (code === 2) return { label: '多云间晴', icon: 'partly' }
  if (code === 3) return { label: '阴', icon: 'cloud' }
  if (code === 45 || code === 48) return { label: '有雾', icon: 'fog' }
  if ([51, 53, 55, 56, 57].includes(code)) return { label: '毛毛雨', icon: 'drizzle' }
  if (code === 61) return { label: '小雨', icon: 'rain' }
  if (code === 63) return { label: '中雨', icon: 'rain' }
  if (code === 65 || code === 66 || code === 67) return { label: '大雨', icon: 'rain' }
  if (code === 71) return { label: '小雪', icon: 'snow' }
  if (code === 73) return { label: '中雪', icon: 'snow' }
  if (code === 75 || code === 77) return { label: '大雪', icon: 'snow' }
  if ([80, 81, 82].includes(code)) return { label: '阵雨', icon: 'rain' }
  if (code === 85 || code === 86) return { label: '阵雪', icon: 'snow' }
  if (code === 95) return { label: '雷暴', icon: 'storm' }
  if (code === 96 || code === 99) return { label: '雷暴伴冰雹', icon: 'storm' }
  return { label: '天气变化中', icon: 'cloud' }
}

export async function fetchCityWeather(cityId: string, signal?: AbortSignal): Promise<WeatherData> {
  const location = getCityCoordinates(cityId)
  if (!location) throw new Error('暂无该城市天气坐标')

  const params = new URLSearchParams({
    lat: String(location.latitude),
    lon: String(location.longitude),
    timezone: location.timezone,
  })
  const response = await fetch(`/api/weather?${params.toString()}`, { signal })
  if (!response.ok) throw new Error('天气服务暂时不可用')
  return response.json()
}

export function summarizeWeatherForAi(weather: WeatherData): string {
  const current = describeWeather(weather.current.weatherCode)
  const nextDays = weather.daily
    .slice(0, 3)
    .map((day) => {
      const condition = describeWeather(day.weatherCode)
      return `${day.date} ${condition.label} ${day.minTemperature}-${day.maxTemperature}°C，降水概率 ${day.precipitationProbability}%`
    })
    .join('；')

  return `当前 ${weather.current.temperature.toFixed(1)}°C，${current.label}，体感 ${weather.current.apparentTemperature.toFixed(1)}°C，湿度 ${weather.current.humidity}%，风速 ${weather.current.windSpeed} km/h。未来三天：${nextDays}。`
}
