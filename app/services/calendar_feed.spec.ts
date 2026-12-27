import { afterEach, describe, expect, it } from 'vitest'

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
