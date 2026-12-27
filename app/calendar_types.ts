// Plain constants and types shared by the server and the Inertia pages.
// The short keys (f/t/cs/v) are kept from v1 so legacy /api/ical URLs still parse.
// `type` rather than `interface`: Inertia page props must have implicit index signatures.

export const ruleFields = {
  summary: 's',
  description: 'd',
  location: 'l',
} as const
export type RuleField = (typeof ruleFields)[keyof typeof ruleFields]

export const ruleTypes = {
  contains: 'c',
  equals: '=',
  notEquals: '!',
  startsWith: 's',
  endsWith: 'e',
  regex: 'r',
} as const
export type RuleType = (typeof ruleTypes)[keyof typeof ruleTypes]

export type Rule = {
  f: RuleField
  t: RuleType
  cs: boolean
  v: string
}

export type ReplaceRule = {
  f: RuleField
  cs: boolean
  from: string
  to: string
}

export type CalendarSource = {
  url: string
  /** Only used for events whose source gives no timezone. */
  timezone: string | null
}

export const MAX_SOURCES = 10

export type CalendarConfig = {
  name: string
  sources: CalendarSource[]
  rules: Rule[]
  replacements: ReplaceRule[]
}
