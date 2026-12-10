import { describe, expect, it } from 'vitest'
import { decodeSharedPlan, encodeSharedPlan, planToText, type AiPlan } from './itinerary'

const plan: AiPlan = {
  title: '上海杭州四日',
  summary: '双城人文美食路线',
  cities: ['上海', '杭州'],
  days: [
    {
      day: 1,
      city: '上海',
      theme: '外滩与老城厢',
      stops: [
        { time: '09:00', type: '景点', name: '外滩', description: '看城市天际线', meta: '免费 · 1.5 小时' },
        { time: '12:00', type: '美食', name: '小笼包', description: '上海经典点心', meta: '人均 35 元' },
      ],
    },
  ],
  budget: { min: 2000, max: 3500 },
  tips: ['提前预约热门博物馆'],
  createdAt: '2026-12-09T10:00:00.000Z',
}

describe('shared plan encoding', () => {
  it('round-trips a structured itinerary through a share code', () => {
    const encoded = encodeSharedPlan(plan)
    expect(encoded.length).toBeGreaterThan(20)
    expect(decodeSharedPlan(encoded)?.title).toBe(plan.title)
    expect(decodeSharedPlan(encoded)?.days[0].stops[0].name).toBe('外滩')
  })

  it('returns null for invalid share codes', () => {
    expect(decodeSharedPlan('not-a-valid-code')).toBeNull()
  })
})

describe('planToText', () => {
  it('formats a readable itinerary for copying', () => {
    const text = planToText(plan)
    expect(text).toContain('上海杭州四日')
    expect(text).toContain('D1 上海')
    expect(text).toContain('外滩')
    expect(text).toContain('¥2000')
  })
})
