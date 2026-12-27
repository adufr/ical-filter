import { describe, expect, it } from 'vitest'

import { calendarSchema, legacyQuerySchema } from './calendar.js'

const url = 'https://example.com/calendar.ics'
const withSources = (...sources: unknown[]) => ({ name: 'Filtered calendar', sources })

describe('calendarSchema', () => {
  it.each([null, undefined, '   '])('normalizes the blank timezone %j to null', (timezone) => {
    const result = calendarSchema.parse(withSources({ url, timezone }))
    expect(result.sources[0].timezone).toBeNull()
  })

  it('rejects invalid timezones, naming the source', () => {
    const result = calendarSchema.safeParse(
      withSources({ url }, { url, timezone: 'Mars/OlympusMons' })
    )
    expect(result.error?.issues[0].path).toEqual(['sources', 1, 'timezone'])
  })

  it('rewrites webcal URLs to https', () => {
    const result = calendarSchema.parse(withSources({ url: 'webcal://example.com/a.ics' }))
    expect(result.sources[0].url).toBe('https://example.com/a.ics')
  })

  it('rejects non-http URLs', () => {
    expect(calendarSchema.safeParse(withSources({ url: 'file:///etc/passwd' })).success).toBe(false)
  })

  it.each([
    [0, false],
    [1, true],
    [10, true],
    [11, false],
  ])('with %i sources, valid is %s', (count, valid) => {
    const sources = Array.from({ length: count }, () => ({ url }))
    expect(calendarSchema.safeParse(withSources(...sources)).success).toBe(valid)
  })
})

describe('legacyQuerySchema', () => {
  const base = { name: 'Legacy', url }

  it('accepts a single rule or several', () => {
    const rule = JSON.stringify({ f: 's', t: 'c', cs: false, v: 'x' })
    expect(legacyQuerySchema.parse({ ...base, rules: rule }).rules).toHaveLength(1)
    expect(legacyQuerySchema.parse({ ...base, rules: [rule, rule] }).rules).toHaveLength(2)
    expect(legacyQuerySchema.parse(base).replacements).toEqual([])
  })
})
