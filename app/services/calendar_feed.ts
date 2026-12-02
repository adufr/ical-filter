import { ICalCalendar } from 'ical-generator'
import ical, { type VEvent } from 'node-ical'
import type { CalendarConfig } from '#calendar_types'
import { fetchIcs } from '#services/fetch_ics'
import { getSourceCalendarTimezone, mapVEventToICalEventData } from '#services/ical'
import { applyReplaceRules, applyRulesFilters, toPlainText } from '#services/rules'

type FeedConfig = Omit<CalendarConfig, 'name'>

/** Indirection so functional tests can serve fixtures without opening the SSRF guard. */
export const source = { fetch: fetchIcs }

async function loadSource(url: string) {
  const ics = await ical.async.parseICS(await source.fetch(url))
  const events = Object.values(ics).filter((item): item is VEvent => item?.type === 'VEVENT')
  return { events, sourceTimezone: getSourceCalendarTimezone(ics.vcalendar) }
}

function transform(events: VEvent[], config: FeedConfig) {
  return applyReplaceRules(applyRulesFilters(events, config.rules), config.replacements)
}

export async function renderFeed(config: CalendarConfig) {
  const { events, sourceTimezone } = await loadSource(config.url)
  const calendar = new ICalCalendar({ name: config.name })
  for (const event of transform(events, config)) {
    calendar.createEvent(
      mapVEventToICalEventData(event, { fallbackTimezone: config.timezone, sourceTimezone })
    )
  }
  return calendar.toString()
}

export interface PreviewEvent {
  uid: string
  start: string
  end: string | null
  allDay: boolean
  summary: string
  location: string | null
  kept: boolean
}

const PREVIEW_LIMIT = 150

/** Upcoming events (kept and dropped) so the page can show what the rules do. */
export async function previewFeed(config: FeedConfig) {
  const { events } = await loadSource(config.url)
  const kept = applyRulesFilters(events, config.rules)
  const replaced = applyReplaceRules(kept, config.replacements)
  // applyReplaceRules maps 1:1 in order, so pair source events with their rewritten copy.
  const keptBySource = new Map(kept.map((event, index) => [event, replaced[index]]))
  const since = Date.now() - 24 * 60 * 60 * 1000

  const upcoming = events
    .filter((event) => (event.end ?? event.start).getTime() >= since)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, PREVIEW_LIMIT)
    .map((event): PreviewEvent => {
      const shown = keptBySource.get(event) ?? event
      return {
        uid: event.uid,
        start: event.start.toISOString(),
        end: event.end?.toISOString() ?? null,
        allDay: Boolean(event.start.dateOnly),
        summary: toPlainText(shown.summary) ?? '',
        location: toPlainText(shown.location) ?? null,
        kept: keptBySource.has(event),
      }
    })

  return { total: events.length, kept: kept.length, events: upcoming }
}
