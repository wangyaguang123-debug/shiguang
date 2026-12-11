import { describe, expect, it } from 'vitest'
import { CITIES } from './data'
import { getCityCoordinates } from './weather'
import { getReservationLink } from './reservations'

describe('expanded city catalogue', () => {
  it('contains at least 24 popular destinations with unique ids', () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(24)
    expect(new Set(CITIES.map((city) => city.id)).size).toBe(CITIES.length)
  })

  it('gives every city enough food and attraction content', () => {
    for (const city of CITIES) {
      expect(city.foods.length, city.name).toBeGreaterThanOrEqual(5)
      expect(city.attractions.length, city.name).toBeGreaterThanOrEqual(9)
      expect(new Set(city.attractions.map((item) => item.id)).size, city.name).toBe(city.attractions.length)
    }
  })

  it('has live weather coordinates and a secure reservation fallback for every city', () => {
    for (const city of CITIES) {
      expect(getCityCoordinates(city.id), city.name).not.toBeNull()
      const link = getReservationLink(city.id, city.attractions[0].id)
      expect(link.url.startsWith('https://'), city.name).toBe(true)
    }
  })
})
