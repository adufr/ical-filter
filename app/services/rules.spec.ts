import { describe, expect, it } from 'vitest'
import type { VEvent } from 'node-ical'
import { type ReplaceRule, type Rule, ruleFields } from '#calendar_types'

import {
  RulesLimitError,
  applyReplaceRules,
  applyRuleFilter,
  applyRulesFilters,
  limitTime,
} from './rules.js'

const mockEvents: VEvent[] = [
  {
    type: 'VEVENT',
    summary: 'Team Meeting',
    description: 'Weekly sync',
    location: 'Room 101',
  },
  {
    type: 'VEVENT',
    summary: 'Lunch Break',
    description: 'Team lunch',
    location: 'Cafeteria',
  },
  {
    type: 'VEVENT',
    summary: 'Veterinary Appointment',
    description: 'Checkup',
    location: 'Veterinary Clinic',
  },
] as VEvent[]

describe('applyRuleFilter', () => {
  it('filters by summary contains', () => {
    const rule: Rule = { f: 's', t: 'c', cs: true, v: 'Team' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.summary).toBe('Team Meeting')
  })

  it('filters by description equals', () => {
    const rule: Rule = { f: 'd', t: '=', cs: true, v: 'Team lunch' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.summary).toBe('Lunch Break')
  })

  it('filters by location not equals', () => {
    const rule: Rule = { f: 'l', t: '!', cs: true, v: 'Room 101' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(2)
    expect(filtered[0]?.location).toBe('Cafeteria')
    expect(filtered[1]?.location).toBe('Veterinary Clinic')
  })

  it('filters by summary starts-with', () => {
    const rule: Rule = { f: 's', t: 's', cs: true, v: 'Team' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.summary).toBe('Team Meeting')
  })

  it('filters by location ends-with', () => {
    const rule: Rule = { f: 'l', t: 'e', cs: true, v: '101' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.location).toBe('Room 101')
  })

  it('respects case sensitivity when cs is true', () => {
    const rule: Rule = { f: 's', t: 'c', cs: true, v: 'team' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(0) // Should not match 'Team Meeting'
  })

  it('ignores case when cs is false', () => {
    const rule: Rule = { f: 's', t: 'c', cs: false, v: 'team' }
    const filtered = applyRuleFilter(mockEvents, rule)
    expect(filtered).toHaveLength(1)
    expect(filtered[0]?.summary).toBe('Team Meeting')
  })

  it('handles case sensitivity with equals', () => {
    const ruleCaseSensitive: Rule = {
      f: 'd',
      t: '=',
      cs: true,
      v: 'team lunch',
    }
    const ruleIgnoreCase: Rule = { f: 'd', t: '=', cs: false, v: 'team lunch' }

    const filteredSensitive = applyRuleFilter(mockEvents, ruleCaseSensitive)
    expect(filteredSensitive).toHaveLength(0) // Should not match 'Team lunch'

    const filteredIgnoreCase = applyRuleFilter(mockEvents, ruleIgnoreCase)
    expect(filteredIgnoreCase).toHaveLength(1)
    expect(filteredIgnoreCase[0]?.description).toBe('Team lunch')
  })

  it('filters by regex literal', () => {
    const rule: Rule = { f: 's', t: 'r', cs: true, v: '/^(Team|Lunch)/' }
    const filtered = applyRuleFilter(mockEvents, rule)

    expect(filtered).toHaveLength(2)
    expect(filtered[0]?.summary).toBe('Team Meeting')
    expect(filtered[1]?.summary).toBe('Lunch Break')
  })

  it('supports regex without delimiters', () => {
    const rule: Rule = { f: 'l', t: 'r', cs: true, v: 'Room|Cafeteria' }
    const filtered = applyRuleFilter(mockEvents, rule)

    expect(filtered).toHaveLength(2)
    expect(filtered[0]?.location).toBe('Room 101')
    expect(filtered[1]?.location).toBe('Cafeteria')
  })

  it('applies case sensitivity to regex filters', () => {
    const ruleCaseSensitive: Rule = { f: 's', t: 'r', cs: true, v: '/team/' }
    const ruleIgnoreCase: Rule = { f: 's', t: 'r', cs: false, v: '/team/' }

    const filteredSensitive = applyRuleFilter(mockEvents, ruleCaseSensitive)
    expect(filteredSensitive).toHaveLength(0)

    const filteredIgnoreCase = applyRuleFilter(mockEvents, ruleIgnoreCase)
    expect(filteredIgnoreCase).toHaveLength(1)
    expect(filteredIgnoreCase[0]?.summary).toBe('Team Meeting')
  })

  it('supports regex literals with global flag in filters', () => {
    const rule: Rule = { f: 's', t: 'r', cs: true, v: '/(Team|Lunch)/g' }
    const filtered = applyRuleFilter(mockEvents, rule)

    expect(filtered).toHaveLength(2)
  })

  it('returns no matches when regex filter is invalid', () => {
    const rule: Rule = { f: 's', t: 'r', cs: true, v: '/(/' }
    const filtered = applyRuleFilter(mockEvents, rule)

    expect(filtered).toHaveLength(0)
  })
})

describe('applyRulesFilters', () => {
  it('applies multiple rules (1)', () => {
    const rules: Rule[] = [
      { f: 's', t: 'c', cs: true, v: 'Team Meeting' },
      { f: 'l', t: 'c', cs: true, v: 'Cafeteria' },
    ]
    const filtered = applyRulesFilters(mockEvents, rules)
    expect(filtered).toHaveLength(2)
    expect(filtered[0]?.summary).toBe('Team Meeting')
    expect(filtered[1]?.location).toBe('Cafeteria')
  })

  it('applies multiple rules (2)', () => {
    const rules: Rule[] = [
      { f: 's', t: 'c', cs: true, v: 'Team Meeting' },
      { f: 'l', t: 's', cs: true, v: 'Veteri' },
    ]
    const filtered = applyRulesFilters(mockEvents, rules)
    expect(filtered).toHaveLength(2)
    expect(filtered[0]?.summary).toBe('Team Meeting')
    expect(filtered[1]?.location).toBe('Veterinary Clinic')
  })

  it('keeps an event matching several rules only once, in source order', () => {
    const rules: Rule[] = [
      { f: 'l', t: 'c', cs: true, v: 'Cafeteria' },
      { f: 'd', t: 'c', cs: false, v: 'team' },
      { f: 's', t: 'c', cs: true, v: 'Team' },
    ]
    const filtered = applyRulesFilters(mockEvents, rules)
    expect(filtered.map((event) => event.summary)).toEqual(['Team Meeting', 'Lunch Break'])
  })
})

describe('applyReplaceRules', () => {
  it('replaces summary text with case sensitivity', () => {
    const replacements: ReplaceRule[] = [{ f: 's', cs: true, from: 'Team', to: 'Product' }]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.summary).toBe('Product Meeting')
    expect(replaced[1]?.summary).toBe('Lunch Break')
  })

  it('replaces description text without case sensitivity', () => {
    const replacements: ReplaceRule[] = [{ f: 'd', cs: false, from: 'team', to: 'engineering' }]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.description).toBe('Weekly sync')
    expect(replaced[1]?.description).toBe('engineering lunch')
  })

  it('applies replacement rules sequentially', () => {
    const replacements: ReplaceRule[] = [
      { f: 's', cs: true, from: 'Team', to: 'Product' },
      { f: 's', cs: true, from: 'Product', to: 'Core Product' },
    ]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.summary).toBe('Core Product Meeting')
  })

  it('does not mutate input events', () => {
    const replacements: ReplaceRule[] = [{ f: 'l', cs: true, from: 'Room', to: 'Office' }]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.location).toBe('Office 101')
    expect(mockEvents[0]?.location).toBe('Room 101')
  })

  it('supports regex literal replacements', () => {
    const replacements: ReplaceRule[] = [{ f: 's', cs: true, from: '/(Team|Lunch)/g', to: 'Focus' }]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.summary).toBe('Focus Meeting')
    expect(replaced[1]?.summary).toBe('Focus Break')
  })

  it('applies cs flag to regex literal replacements', () => {
    const replacements: ReplaceRule[] = [{ f: 's', cs: false, from: '/team/', to: 'Focus' }]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.summary).toBe('Focus Meeting')
  })

  it('falls back to plain string replacement when regex is invalid', () => {
    const replacements: ReplaceRule[] = [{ f: 's', cs: true, from: '/(/', to: 'X' }]
    const replaced = applyReplaceRules(mockEvents, replacements)

    expect(replaced[0]?.summary).toBe('Team Meeting')
  })
})

describe('limitTime', () => {
  it('returns the result, and keeps errors as they are', () => {
    expect(limitTime(() => [1, 2])).toEqual([1, 2])
    expect(() =>
      limitTime(() => {
        throw new TypeError('mine')
      })
    ).toThrow(TypeError)
  })

  it('interrupts a regex that never finishes', () => {
    const run = () => /^(a+)+$/.test(`${'a'.repeat(40)}!`)
    expect(() => limitTime(run, 50)).toThrow(RulesLimitError)
  })
})

it('stops replacements that keep multiplying the text', () => {
  const grow = { f: ruleFields.summary, cs: true, from: 'a', to: 'a'.repeat(500) }
  const event = { type: 'VEVENT', summary: 'a' } as VEvent
  expect(() => applyReplaceRules([event], [grow, grow, grow])).toThrow(RulesLimitError)
})
