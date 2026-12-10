export type Pace = '轻松' | '适中' | '紧凑'
export type Interest = '人文' | '自然' | '拍照' | '亲子' | '美食'
export type AttractionCategory = Interest

export interface Food {
  id: string
  name: string
  category: string
  price: number
  area: string
  description: string
  tags: string[]
}

export interface Attraction {
  id: string
  name: string
  category: AttractionCategory
  duration: string
  ticket: string
  area: string
  description: string
  bestTime: string
}

export interface CityPalette {
  from: string
  to: string
  accent: string
  ink: string
}

export interface City {
  id: string
  name: string
  englishName: string
  province: string
  aliases: string[]
  tagline: string
  description: string
  bestSeason: string
  suggestedDays: string
  dailyBudget: { min: number; max: number }
  tags: string[]
  palette: CityPalette
  foods: Food[]
  attractions: Attraction[]
  tips: string[]
}

export interface TravelPreferences {
  days: 1 | 2 | 3
  pace: Pace
  interest: Interest
  variant?: number
}

export interface PlanStop {
  time: string
  type: '景点' | '美食'
  name: string
  description: string
  meta: string
  category?: string
}

export interface DayPlan {
  day: number
  theme: string
  area: string
  transportTip: string
  stops: PlanStop[]
}

export interface GeneratedPlan {
  city: City
  preferences: TravelPreferences
  days: DayPlan[]
  budget: { min: number; max: number }
  summary: string
  tips: string[]
}
