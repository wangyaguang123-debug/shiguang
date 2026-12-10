import { describe, expect, it } from 'vitest'
import { describeWeather, summarizeWeatherForAi, type WeatherData } from './weather'

const sampleWeather: WeatherData = {
  source: 'Open-Meteo',
  updatedAt: '2026-12-09T10:00:00.000Z',
  timezone: 'Asia/Shanghai',
  current: {
    time: '2026-12-09T18:00',
    temperature: 12.4,
    apparentTemperature: 10.8,
    humidity: 61,
    precipitation: 0.2,
    weatherCode: 61,
    windSpeed: 8.5,
    isDay: false,
  },
  daily: [
    {
      date: '2026-12-09',
      weatherCode: 61,
      maxTemperature: 14,
      minTemperature: 8,
      precipitationProbability: 78,
    },
    {
      date: '2026-12-10',
      weatherCode: 3,
      maxTemperature: 15,
      minTemperature: 9,
      precipitationProbability: 20,
    },
  ],
}

describe('describeWeather', () => {
  it('maps common WMO weather codes to Chinese labels and icon kinds', () => {
    expect(describeWeather(0).label).toContain('晴')
    expect(describeWeather(61).label).toContain('雨')
    expect(describeWeather(95).icon).toBe('storm')
  })
})

describe('summarizeWeatherForAi', () => {
  it('creates a compact weather summary for the model', () => {
    const summary = summarizeWeatherForAi(sampleWeather)
    expect(summary).toContain('12.4')
    expect(summary).toContain('小雨')
    expect(summary).toContain('78%')
  })
})
