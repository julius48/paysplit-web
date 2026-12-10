import { describe, expect, it } from 'vitest'
import { allocatedByOthers, ruleAmount } from '../features/rules/allocation'
import type { SplitRule } from '../api/types'
import { formatMoney, koboToInput, parseMoneyToKobo, percentOf } from './money'

describe('parseMoneyToKobo', () => {
  it('parses naira strings to integer kobo without float error', () => {
    expect(parseMoneyToKobo('850,000')).toBe(85_000_000)
    expect(parseMoneyToKobo('0.1')).toBe(10)
    expect(parseMoneyToKobo('1,234.56')).toBe(123_456)
    expect(parseMoneyToKobo('₦ 19.99')).toBe(1_999)
  })
  it('rejects invalid input', () => {
    for (const bad of ['', 'abc', '1.234', '-5', '1.2.3']) expect(parseMoneyToKobo(bad)).toBeNull()
  })
})

describe('formatting', () => {
  it('formats kobo as naira', () => {
    expect(formatMoney(85_000_000)).toMatch(/850,000/)
    expect(formatMoney(-15_000, 'NGN', { signed: true })).toMatch(/^-.*150/)
    expect(formatMoney(undefined)).toBe('—')
  })
  it('round-trips to form input', () => {
    expect(koboToInput(150_000)).toBe('1500')
    expect(koboToInput(150_050)).toBe('1500.50')
  })
})

describe('allocation', () => {
  const salary = 60_000_000 // ₦600,000
  const rule = (p: Partial<SplitRule>): SplitRule => ({ id: Math.random().toString(), name: 'r', priority: 1, destinationType: 'wallet', method: 'fixed', value: 0, status: 'active', ...p })

  it('percentages round down so they never exceed the salary', () => {
    expect(percentOf(100_001, 33.33)).toBe(33_330) // 33330.33 -> floor
    expect(percentOf(salary, 10)).toBe(6_000_000)
  })

  it('matches the brief example: 10% + 100k + 50k + 200k of 600k', () => {
    const rules = [
      rule({ method: 'percentage', value: 10 }),
      rule({ value: 10_000_000 }),
      rule({ value: 5_000_000 }),
      rule({ value: 20_000_000 }),
    ]
    expect(allocatedByOthers(rules, salary)).toBe(41_000_000) // ₦410,000, leaving ₦190,000
  })

  it('ignores paused rules and the rule being edited', () => {
    const editing = rule({ value: 1_000_000 })
    const rules = [editing, rule({ value: 2_000_000, status: 'paused' }), rule({ value: 3_000_000 })]
    expect(allocatedByOthers(rules, salary, editing.id)).toBe(3_000_000)
    expect(ruleAmount({ method: 'percentage', value: 50 }, salary)).toBe(30_000_000)
  })
})
