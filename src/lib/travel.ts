import { CITIES } from './data'
import type {
  Attraction,
  City,
  DayPlan,
  GeneratedPlan,
  PlanStop,
  TravelPreferences,
} from './types'

const normalize = (value: string) => value.trim().toLowerCase()

export function searchCities(query: string): City[] {
  const keyword = normalize(query)
  if (!keyword) return []

  return CITIES.filter((city) => {
    const haystack = [
      city.name,
      city.englishName,
      city.province,
      ...city.aliases,
      ...city.tags,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(keyword)
  })
}

export function getCityById(id: string): City {
  const city = CITIES.find((item) => item.id === id)
  if (!city) throw new Error(`Unknown city: ${id}`)
  return city
}

export function filterFoods(city: City, category: string) {
  if (category === '全部') return city.foods
  return city.foods.filter((item) => item.category === category)
}

export function filterAttractions(city: City, category: string) {
  if (category === '全部') return city.attractions
  return city.attractions.filter((item) => item.category === category)
}

export function getFoodCategories(city: City): string[] {
  return ['全部', ...Array.from(new Set(city.foods.map((item) => item.category)))]
}

export function getAttractionCategories(city: City): string[] {
  return ['全部', ...Array.from(new Set(city.attractions.map((item) => item.category)))]
}

function rotate<T>(items: T[], offset: number): T[] {
  if (items.length === 0) return []
  const normalizedOffset = ((offset % items.length) + items.length) % items.length
  return [...items.slice(normalizedOffset), ...items.slice(0, normalizedOffset)]
}

function rankAttractions(city: City, preferences: TravelPreferences): Attraction[] {
  const matching = city.attractions.filter((item) => item.category === preferences.interest)
  const remaining = city.attractions.filter((item) => item.category !== preferences.interest)
  const variant = preferences.variant ?? 0
  return [...rotate(matching, variant), ...rotate(remaining, variant)]
}

function makeAttractionStop(attraction: Attraction, time: string): PlanStop {
  return {
    time,
    type: '景点',
    name: attraction.name,
    description: attraction.description,
    meta: `${attraction.duration} · ${attraction.ticket} · ${attraction.bestTime}`,
    category: attraction.category,
  }
}

function makeFoodStop(name: string, description: string, meta: string, category: string, time: string): PlanStop {
  return {
    time,
    type: '美食',
    name,
    description,
    meta,
    category,
  }
}

function buildDay(
  city: City,
  dayIndex: number,
  attractions: Attraction[],
  preferences: TravelPreferences,
): DayPlan {
  const lunch = city.foods[(dayIndex * 2) % city.foods.length]
  const dinner = city.foods[(dayIndex * 2 + 1) % city.foods.length]
  const areas = Array.from(new Set(attractions.map((item) => item.area)))
  const stops: PlanStop[] = []

  if (attractions.length === 2) {
    stops.push(
      makeAttractionStop(attractions[0], '09:00'),
      makeFoodStop(lunch.name, lunch.description, `午餐 · ¥${lunch.price}/人 · ${lunch.area}`, lunch.category, '12:30'),
      makeAttractionStop(attractions[1], '14:00'),
      makeFoodStop(dinner.name, dinner.description, `晚餐 · ¥${dinner.price}/人 · ${dinner.area}`, dinner.category, '18:00'),
    )
  } else {
    stops.push(
      makeAttractionStop(attractions[0], '08:30'),
      makeFoodStop(lunch.name, lunch.description, `午餐 · ¥${lunch.price}/人 · ${lunch.area}`, lunch.category, '11:45'),
      makeAttractionStop(attractions[1], '13:30'),
      makeAttractionStop(attractions[2], '15:30'),
      makeFoodStop(dinner.name, dinner.description, `晚餐 · ¥${dinner.price}/人 · ${dinner.area}`, dinner.category, '18:30'),
    )
  }

  const transportTip =
    areas.length > 1
      ? `当天跨 ${areas.length} 个区域，优先地铁串联，景点之间预留 20-30 分钟。`
      : `当天集中在${areas[0]}，建议以步行为主，累了再打车。`

  return {
    day: dayIndex + 1,
    theme: `第 ${dayIndex + 1} 天 · ${attractions[0].area.split('·')[0]}${preferences.interest}线`,
    area: areas.join(' / '),
    transportTip,
    stops,
  }
}

export function generateItinerary(city: City, preferences: TravelPreferences): GeneratedPlan {
  const attractionsPerDay = preferences.pace === '轻松' ? 2 : 3
  const ranked = rankAttractions(city, preferences)
  const totalNeeded = attractionsPerDay * preferences.days
  const selected = Array.from({ length: totalNeeded }, (_, index) => ranked[index % ranked.length])

  const days = Array.from({ length: preferences.days }, (_, dayIndex) =>
    buildDay(
      city,
      dayIndex,
      selected.slice(dayIndex * attractionsPerDay, (dayIndex + 1) * attractionsPerDay),
      preferences,
    ),
  )

  const paceFactor = preferences.pace === '紧凑' ? 1.08 : preferences.pace === '轻松' ? 0.94 : 1
  const budget = {
    min: Math.round(city.dailyBudget.min * preferences.days * paceFactor),
    max: Math.round(city.dailyBudget.max * preferences.days * paceFactor),
  }

  const routeAreas = Array.from(new Set(days.flatMap((day) => day.area.split(' / ')))).slice(0, 4)
  const summary = `以「${preferences.interest}」为主线，按${preferences.pace}节奏安排 ${preferences.days} 天。路线覆盖 ${routeAreas.join('、')}，把代表性景点与当地味道放在同一条动线上。`

  return {
    city,
    preferences,
    days,
    budget,
    summary,
    tips: [
      ...city.tips,
      '营业时间、预约规则和票价可能调整，出发前请以官方信息为准。',
      '生成结果是旅行灵感，可根据体力、天气与同行人情况灵活调整。',
    ].slice(0, 5),
  }
}

export function planToText(plan: GeneratedPlan): string {
  const dayText = plan.days
    .map((day) => {
      const stops = day.stops
        .map((stop) => `${stop.time} ${stop.type}｜${stop.name}\n${stop.description}\n${stop.meta}`)
        .join('\n')
      return `${day.theme}\n区域：${day.area}\n${stops}\n交通：${day.transportTip}`
    })
    .join('\n\n')

  return `漫游食光 · ${plan.city.name} ${plan.preferences.days} 日攻略\n\n${plan.summary}\n预算参考：¥${plan.budget.min}-${plan.budget.max}/人\n\n${dayText}\n\n旅行贴士\n${plan.tips.map((tip) => `· ${tip}`).join('\n')}`
}
