import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Rule } from '#calendar_types'

import { fetchIcs } from './fetch_ics.js'
import { previewFeed, renderFeed, source } from './calendar_feed.js'

const event = (uid: string, start: string, summary: string) =>
  `BEGIN:VEVENT\nUID:${uid}\nDTSTART${start}\nSUMMARY:${summary}\nEND:VEVENT`

function serve(feeds: Record<string, string[]>) {
  source.fetch = async (url) => ['BEGIN:VCALENDAR', ...feeds[url], 'END:VCALENDAR'].join('\n')
}
afterEach(() => {
  source.fetch = fetchIcs
})

const config = (...timezones: (string | null)[]) => ({
  name: 'Merged',
  sources: timezones.map((timezone, index) => ({ url: 'abc'[index], timezone })),
  rules: [],
  replacements: [],
})
async function starts(...timezones: (string | null)[]) {
  const { events } = await previewFeed(config(...timezones))
  return events.map(({ summary, start }) => [summary, start])
}

describe('merging sources', () => {
  it('reads events without a timezone in the timezone of their own source, DST included', async () => {
    serve({
      a: [
        event('winter', ':20990115T100000', 'Paris winter'),
        event('summer', ':20990715T100000', 'Paris summer'),
      ],
      b: [event('ny', ':20990115T100000', 'New York winter')],
    })
    expect(await starts('Europe/Paris', 'America/New_York')).toEqual([
      ['Paris winter', '2099-01-15T09:00:00.000Z'],
      ['New York winter', '2099-01-15T15:00:00.000Z'],
      ['Paris summer', '2099-07-15T08:00:00.000Z'],
    ])
    const ics = await renderFeed(config('Europe/Paris', 'America/New_York'))
    expect(ics).toContain('DTSTART;TZID=Europe/Paris:20990115T100000')
    expect(ics).toContain('DTSTART;TZID=America/New_York:20990115T100000')
  })

  it('does not move events that carry a timezone, nor all-day events', async () => {
    serve({
      a: [
        event('day', ';VALUE=DATE:20990114', 'All day'),
        event('utc', ':20990115T100000Z', 'UTC'),
        event('tokyo', ';TZID=Asia/Tokyo:20990116T100000', 'Tokyo'),
      ],
    })
    expect(await starts('America/New_York')).toEqual([
      ['All day', '2099-01-14T00:00:00.000Z'],
      ['UTC', '2099-01-15T10:00:00.000Z'],
      ['Tokyo', '2099-01-16T01:00:00.000Z'],
    ])
  })

  it('keeps one copy of an event found at the same moment in several sources', async () => {
    serve({
      a: [event('x', ':20990115T100000', 'First')],
      b: [event('x', ':20990115T090000Z', 'Second')],
    })
    expect(await starts('Europe/Paris', null)).toEqual([['First', '2099-01-15T09:00:00.000Z']])
  })

  it('gives a new UID to a different event that reuses one', async () => {
    serve({
      a: [event('1', ':20990115T100000Z', 'First')],
      b: [event('1', ':20990116T100000Z', 'Second')],
      c: [event('1', ':20990116T100000Z', 'Same as second')],
    })
    const ics = await renderFeed(config(null, null, null))
    expect(ics.match(/^UID:.*$/gm)?.map((line) => line.trim())).toEqual(['UID:1', 'UID:1-source-2'])
  })
})

describe('recurring events', () => {
  const only = (...lines: string[]) => serve({ a: ['BEGIN:VEVENT', ...lines, 'END:VEVENT'] })
  const lines = async (timezone: string | null = null, rules: Rule[] = []) => {
    const ics = await renderFeed({ ...config(timezone), rules })
    return ics.split('\r\n')
  }
  const PARIS = 'TZID=Europe/Paris'
  const weekly = [
    'UID:w',
    `DTSTART;${PARIS}:20990302T100000`,
    `DTEND;${PARIS}:20990302T110000`,
    'RRULE:FREQ=WEEKLY;COUNT=5',
    'SUMMARY:Weekly',
  ]
  const changed = (summary: string, ...extra: string[]) => [
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:w',
    `RECURRENCE-ID;${PARIS}:20990309T100000`,
    `DTSTART;${PARIS}:20990310T150000`,
    `DTEND;${PARIS}:20990310T160000`,
    `SUMMARY:${summary}`,
    ...extra,
  ]

  it('exports the rule and its exceptions', async () => {
    only(...weekly, `EXDATE;${PARIS}:20990309T100000,20990406T100000`)
    const ics = await lines()
    expect(ics).toContain('DTSTART;TZID=Europe/Paris:20990302T100000')
    expect(ics).toContain('RRULE:FREQ=WEEKLY;COUNT=5')
    // The second one falls after the clocks change.
    expect(ics.filter((line) => line.startsWith('EXDATE'))).toEqual([
      'EXDATE:20990309T090000Z',
      'EXDATE:20990406T080000Z',
    ])
  })

  it('exports a moved occurrence once, tied to the original date', async () => {
    only(...weekly, ...changed('Moved'))
    const ics = await lines()
    expect(ics.filter((line) => line === 'BEGIN:VEVENT')).toHaveLength(2)
    expect(ics.filter((line) => line === 'UID:w')).toHaveLength(2)
    expect(ics).toContain('RECURRENCE-ID;TZID=Europe/Paris:20990309T100000')
    expect(ics).toContain('DTSTART;TZID=Europe/Paris:20990310T150000')
  })

  it('removes a cancelled occurrence', async () => {
    only(...weekly, ...changed('Weekly', 'STATUS:CANCELLED'))
    const ics = await lines()
    expect(ics.filter((line) => line === 'BEGIN:VEVENT')).toHaveLength(1)
    expect(ics).toContain('EXDATE:20990309T090000Z')
  })

  it('does not bring back the original of a filtered-out occurrence', async () => {
    only(...weekly, ...changed('Moved'))
    const ics = await lines(null, [{ f: 's', t: 'c', cs: false, v: 'weekly' }])
    expect(ics).not.toContain('SUMMARY:Moved')
    expect(ics).toContain('EXDATE:20990309T090000Z')
  })

  it('reads the end date and exceptions in the chosen timezone', async () => {
    only(
      'UID:f',
      'DTSTART:20990302T100000',
      'RRULE:FREQ=DAILY;UNTIL=20990305T100000',
      'EXDATE:20990303T100000',
      'SUMMARY:x'
    )
    const inNewYork = await lines('America/New_York')
    expect(inNewYork).toContain('RRULE:FREQ=DAILY;UNTIL=20990305T150000Z')
    expect(inNewYork).toContain('EXDATE:20990303T150000Z')
    const floating = await lines()
    expect(floating).toContain('RRULE:FREQ=DAILY;UNTIL=20990305T100000')
    expect(floating).toContain('EXDATE:20990303T100000')
  })

  it('keeps all-day series on dates', async () => {
    only(
      'UID:d',
      'DTSTART;VALUE=DATE:20990302',
      'RRULE:FREQ=YEARLY',
      'EXDATE;VALUE=DATE:21000302',
      'SUMMARY:x'
    )
    const ics = await lines('America/New_York')
    expect(ics).toContain('DTSTART;VALUE=DATE:20990302')
    expect(ics).toContain('RRULE:FREQ=YEARLY')
    expect(ics).toContain('EXDATE;VALUE=DATE:21000302')
  })

  it('previews coming occurrences of a series that started long ago', async () => {
    vi.useFakeTimers({ now: new Date('2099-03-05T12:00:00Z'), toFake: ['Date'] })
    try {
      only(...weekly, ...changed('Moved'))
      expect(await starts(null)).toEqual([
        ['Moved', '2099-03-10T14:00:00.000Z'],
        ['Weekly', '2099-03-16T09:00:00.000Z'],
        ['Weekly', '2099-03-23T09:00:00.000Z'],
        ['Weekly', '2099-03-30T08:00:00.000Z'],
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('merges a series found in two sources, changes included', async () => {
    const series = ['BEGIN:VEVENT', ...weekly, ...changed('Moved'), 'END:VEVENT']
    serve({ a: series, b: series })
    const ics = await renderFeed(config(null, null))
    expect(ics.split('BEGIN:VEVENT').length - 1).toBe(2)
  })
})
