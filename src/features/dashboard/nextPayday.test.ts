import { describe, expect, it } from 'vitest'
import { nextPayday } from './useDerivedSummary'

const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')

describe('nextPayday', () => {
  it('returns this month when payday has not passed', () => expect(ymd(nextPayday(25, new Date(2026, 11, 10)))).toBe('2026-12-25'))
  it('counts today as the next payday', () => expect(ymd(nextPayday(10, new Date(2026, 11, 10, 15)))).toBe('2026-12-10'))
  it('rolls over to next month (and year)', () => expect(ymd(nextPayday(5, new Date(2026, 11, 10)))).toBe('2027-1-5'))
  it('clamps day 31 to the end of a short month', () => expect(ymd(nextPayday(31, new Date(2027, 1, 3)))).toBe('2027-2-28'))
})
