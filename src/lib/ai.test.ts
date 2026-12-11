import { describe, expect, it } from 'vitest'
import { compactCityContext, getQuickPrompts, buildCityDirectory } from './ai'
import { getCityById } from './travel'

describe('compactCityContext', () => {
  const chengdu = getCityById('chengdu')

  it('keeps the useful travel context and trims long lists', () => {
    const context = compactCityContext(chengdu)
    expect(context.city.name).toBe('成都')
    expect(context.foods).toHaveLength(4)
    expect(context.attractions).toHaveLength(4)
    expect(context.tips.length).toBeLessThanOrEqual(3)
  })

  it('does not send visual palette or unrelated metadata', () => {
    const context = compactCityContext(chengdu)
    expect(context).not.toHaveProperty('palette')
    expect(context.foods[0]).not.toHaveProperty('id')
  })
})

describe('getQuickPrompts', () => {
  it('uses city-aware prompts when a city is selected without restricting other cities', () => {
    const city = getCityById('chengdu')
    const prompts = getQuickPrompts(city)
    expect(prompts).toHaveLength(3)
    expect(prompts).toContain('北京现在天气怎么样？')
  })

  it('uses general prompts without a city', () => {
    expect(getQuickPrompts(null)[0]).toContain('周末')
  })
})

describe('buildCityDirectory', () => {
  it('exposes every curated city for cross-city questions', () => {
    const directory = buildCityDirectory()
    expect(directory).toHaveLength(24)
    expect(directory.map((city) => city.name)).toEqual(
      expect.arrayContaining(['北京', '上海', '成都', '杭州', '深圳', '哈尔滨', '拉萨']),
    )
    expect(directory[0].topAttractions.length).toBeLessThanOrEqual(3)
  })
})

