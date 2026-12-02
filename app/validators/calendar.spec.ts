import { describe, expect, it } from 'vitest'

import { calendarSchema, legacyQuerySchema } from './calendar.js'

const base = { name: 'Filtered calendar', url: 'https://example.com/calendar.ics' }

describe('calendarSchema', () => {
  it('normalizes a blank timezone to undefined', () => {
    const result = calendarSchema.parse({ ...base, timezone: '   ' })
    expect(result.timezone).toBeUndefined()
  })

  it('rejects invalid manual timezones', () => {
    expect(calendarSchema.safeParse({ ...base, timezone: 'Mars/OlympusMons' }).success).toBe(false)
  })

  it('rewrites webcal URLs to https', () => {
    const result = calendarSchema.parse({ ...base, url: 'webcal://example.com/a.ics' })
    expect(result.url).toBe('https://example.com/a.ics')
  })

  it('rejects non-http URLs', () => {
    expect(calendarSchema.safeParse({ ...base, url: 'file:///etc/passwd' }).success).toBe(false)
  })
})

describe('legacyQuerySchema', () => {
  it('accepts a single rule or several', () => {
    const rule = JSON.stringify({ f: 's', t: 'c', cs: false, v: 'x' })
    expect(legacyQuerySchema.parse({ ...base, rules: rule }).rules).toHaveLength(1)
    expect(legacyQuerySchema.parse({ ...base, rules: [rule, rule] }).rules).toHaveLength(2)
    expect(legacyQuerySchema.parse(base).replacements).toEqual([])
  })
})
