import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'

export interface AiPlanStop {
  time: string
  type: '景点' | '美食' | '交通'
  name: string
  description: string
  meta: string
}

export interface AiPlanDay {
  day: number
  city: string
  theme: string
  stops: AiPlanStop[]
}

export interface AiPlan {
  id?: string
  title: string
  summary: string
  cities: string[]
  days: AiPlanDay[]
  budget: { min: number; max: number }
  tips: string[]
  createdAt: string
}

export function encodeSharedPlan(plan: AiPlan): string {
  return compressToEncodedURIComponent(JSON.stringify(plan))
}

export function decodeSharedPlan(code: string): AiPlan | null {
  try {
    const decoded = decompressFromEncodedURIComponent(code)
    if (!decoded) return null
    const plan = JSON.parse(decoded) as AiPlan
    if (!plan || typeof plan.title !== 'string' || !Array.isArray(plan.days)) return null
    return plan
  } catch {
    return null
  }
}

export function planToText(plan: AiPlan): string {
  const days = plan.days
    .map((day) => {
      const stops = day.stops
        .map((stop) => `${stop.time} ${stop.type}｜${stop.name}\n${stop.description}\n${stop.meta}`)
        .join('\n')
      return `D${day.day} ${day.city} · ${day.theme}\n${stops}`
    })
    .join('\n\n')

  const budget = plan.budget.max > 0
    ? `预算参考：¥${plan.budget.min}–${plan.budget.max}/人`
    : ''

  return `${plan.title}\n\n${plan.summary}\n${budget}\n\n${days}\n\n旅行提示\n${plan.tips.map((tip) => `· ${tip}`).join('\n')}`
}
