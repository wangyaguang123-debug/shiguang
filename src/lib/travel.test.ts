import { describe, expect, it } from 'vitest'
import {
  filterAttractions,
  filterFoods,
  generateItinerary,
  getCityById,
  searchCities,
} from './travel'

describe('searchCities', () => {
  it('finds a city by exact name', () => {
    expect(searchCities('成都')[0]?.id).toBe('chengdu')
  })

  it('finds a city by alias and province', () => {
    expect(searchCities('蓉城')[0]?.id).toBe('chengdu')
    expect(searchCities('四川')[0]?.id).toBe('chengdu')
  })

  it('supports partial matches and trims whitespace', () => {
    const ids = searchCities('  州 ').map((city) => city.id)
    expect(ids).toEqual(expect.arrayContaining(['hangzhou', 'guangzhou']))
  })

  it('returns no results for blank or unknown queries', () => {
    expect(searchCities('   ')).toEqual([])
    expect(searchCities('不存在的城市')).toEqual([])
  })
})

describe('city filters', () => {
  const chengdu = getCityById('chengdu')

  it('returns all foods for the all category', () => {
    expect(filterFoods(chengdu, '全部')).toHaveLength(chengdu.foods.length)
  })

  it('filters foods and attractions by category', () => {
    const foodCategory = chengdu.foods[0].category
    const attractionCategory = chengdu.attractions[0].category
    expect(filterFoods(chengdu, foodCategory).every((food) => food.category === foodCategory)).toBe(true)
    expect(
      filterAttractions(chengdu, attractionCategory).every(
        (attraction) => attraction.category === attractionCategory,
      ),
    ).toBe(true)
  })
})

describe('generateItinerary', () => {
  const chengdu = getCityById('chengdu')

  it('creates one plan per requested day with 2-3 attractions each', () => {
    const plan = generateItinerary(chengdu, { days: 3, pace: '适中', interest: '人文' })
    expect(plan.days).toHaveLength(3)
    for (const day of plan.days) {
      const attractionCount = day.stops.filter((stop) => stop.type === '景点').length
      expect(attractionCount).toBeGreaterThanOrEqual(2)
      expect(attractionCount).toBeLessThanOrEqual(3)
      expect(day.stops.some((stop) => stop.type === '美食')).toBe(true)
    }
  })

  it('prioritizes attractions matching the selected interest', () => {
    const plan = generateItinerary(chengdu, { days: 1, pace: '紧凑', interest: '拍照' })
    const firstAttraction = plan.days[0].stops.find((stop) => stop.type === '景点')
    expect(firstAttraction?.name).toBeTruthy()
    expect(firstAttraction?.category).toBe('拍照')
  })

  it('uses fewer attractions on a relaxed pace than a compact pace', () => {
    const relaxed = generateItinerary(chengdu, { days: 2, pace: '轻松', interest: '美食' })
    const compact = generateItinerary(chengdu, { days: 2, pace: '紧凑', interest: '美食' })
    const count = (plan: typeof relaxed) =>
      plan.days.flatMap((day) => day.stops).filter((stop) => stop.type === '景点').length
    expect(count(relaxed)).toBeLessThan(count(compact))
  })

  it('increases the estimated budget with more days', () => {
    const oneDay = generateItinerary(chengdu, { days: 1, pace: '适中', interest: '人文' })
    const threeDays = generateItinerary(chengdu, { days: 3, pace: '适中', interest: '人文' })
    expect(threeDays.budget.max).toBeGreaterThan(oneDay.budget.max)
  })
})
