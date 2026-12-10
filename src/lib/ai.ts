import { CITIES } from './data'
import type { City } from './types'

export interface AiCityContext {
  city: {
    name: string
    tagline: string
    description: string
    bestSeason: string
    suggestedDays: string
    dailyBudget: { min: number; max: number }
    tags: string[]
  }
  foods: Array<{
    name: string
    category: string
    price: number
    area: string
    description: string
  }>
  attractions: Array<{
    name: string
    category: string
    duration: string
    ticket: string
    area: string
    description: string
    bestTime: string
  }>
  tips: string[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export function compactCityContext(city: City): AiCityContext {
  return {
    city: {
      name: city.name,
      tagline: city.tagline,
      description: city.description,
      bestSeason: city.bestSeason,
      suggestedDays: city.suggestedDays,
      dailyBudget: city.dailyBudget,
      tags: city.tags,
    },
    foods: city.foods.slice(0, 4).map((food) => ({
      name: food.name,
      category: food.category,
      price: food.price,
      area: food.area,
      description: food.description,
    })),
    attractions: city.attractions.slice(0, 4).map((attraction) => ({
      name: attraction.name,
      category: attraction.category,
      duration: attraction.duration,
      ticket: attraction.ticket,
      area: attraction.area,
      description: attraction.description,
      bestTime: attraction.bestTime,
    })),
    tips: city.tips.slice(0, 3),
  }
}

export function getQuickPrompts(city: City | null): string[] {
  if (!city) {
    return [
      '推荐一个适合周末去的城市',
      '第一次去成都需要注意什么？',
      '两天一夜怎么安排比较合理？',
    ]
  }

  return [
    `第一次去${city.name}怎么玩？`,
    '北京现在天气怎么样？',
    '上海去杭州怎么方便？',
  ]
}

export function getWelcomeMessage(city: City | null): string {
  return city
    ? `你好，我是你的旅行搭子。你可以问任意城市的美食、天气、交通和联游计划；当前浏览${city.name}时，我会优先结合这里的精选信息。`
    : '你好，我是你的旅行搭子。先选一座城市会更准确，也可以直接问我周末去哪儿、两天一夜怎么安排。'
}

export function buildCityDirectory() {
  return CITIES.map((city) => ({
    name: city.name,
    province: city.province,
    tags: city.tags,
    topFoods: city.foods.slice(0, 3).map((food) => food.name),
    topAttractions: city.attractions.slice(0, 3).map((attraction) => attraction.name),
  }))
}
