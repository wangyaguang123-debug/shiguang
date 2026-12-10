import { describe, expect, it } from 'vitest'
import { getReservationLink, RESERVATION_PORTALS } from './reservations'

describe('getReservationLink', () => {
  it('returns a direct official site for known attractions', () => {
    const link = getReservationLink('beijing', 'bj-a1')
    expect(link.direct).toBe(true)
    expect(link.url).toContain('dpm.org.cn')
    expect(link.label).toContain('官网')
  })

  it('falls back to the official city tourism portal', () => {
    const link = getReservationLink('beijing', 'bj-unknown')
    expect(link.direct).toBe(false)
    expect(link.url).toBe(RESERVATION_PORTALS.beijing.url)
  })

  it('only uses secure https links', () => {
    expect(Object.values(RESERVATION_PORTALS).every((portal) => portal.url.startsWith('https://'))).toBe(true)
  })
})
