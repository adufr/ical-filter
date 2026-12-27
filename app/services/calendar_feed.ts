import { ICalCalendar } from 'ical-generator'
import ical, { type VEvent } from 'node-ical'
import type { CalendarConfig, CalendarSource } from '#calendar_types'
import { FetchIcsError, fetchIcs } from '#services/fetch_ics'
import {
  getSourceCalendarTimezone,
  mapVEventToICalEventData,
  resolveEventTimezone,
  toInstant,
} from '#services/ical'
import { applyReplaceRules, applyRulesFilters, limitTime, toPlainText } from '#services/rules'

type FeedConfig = Omit<CalendarConfig, 'name'>

/** Indirection so functional tests can serve fixtures without opening the SSRF guard. */
export const source = { fetch: fetchIcs }

type LoadedSource = {
  events: VEvent[]
  timezones: { fallbackTimezone?: string; sourceTimezone?: string }
}

async function loadSource({ url, timezone }: CalendarSource): Promise<LoadedSource> {
  const ics = await ical.async.parseICS(await source.fetch(url))
  return {
    events: Object.values(ics).filter((item): item is VEvent => item?.type === 'VEVENT'),
    timezones: {
      fallbackTimezone: timezone ?? undefined,
      sourceTimezone: getSourceCalendarTimezone(ics.vcalendar),
    },
  }
}

const startOf = (event: VEvent, { timezones }: LoadedSource) =>
  toInstant(event.start, resolveEventTimezone(event, timezones))

/**
 * An event already in an earlier source (same UID and start) is dropped. The same UID at another
 * time is an unrelated event from a feed with weak ids, so it gets its own UID.
 */
export function dedupeSources(sources: LoadedSource[]) {
  const seen = new Map<string, Set<number>>()
  return sources.map((loaded, index) => {
    const own: [string, number][] = []
    const events = loaded.events.flatMap((event) => {
      if (!event.uid) return [event]
      const start = startOf(event, loaded).getTime()
      own.push([event.uid, start])
      const earlier = seen.get(event.uid)
      if (!earlier) return [event]
      if (earlier.has(start)) return []
      return [{ ...event, uid: `${event.uid}-source-${index + 1}` }]
    })
    for (const [uid, start] of own) seen.set(uid, (seen.get(uid) ?? new Set()).add(start))
    return { ...loaded, events }
  })
}

/** One failing source fails the feed: calendar apps then keep their last copy, not a partial one. */
async function loadSources(sources: CalendarSource[]) {
  if (sources.length === 1) return [await loadSource(sources[0])]
  const loaded = await Promise.all(
    sources.map((config, index) =>
      loadSource(config).catch((error) => {
        const reason = error instanceof FetchIcsError ? error.message : 'Could not read it'
        throw new FetchIcsError(`Source ${index + 1}: ${reason}`)
      })
    )
  )
  return dedupeSources(loaded)
}

export async function renderFeed(config: CalendarConfig) {
  const sources = await loadSources(config.sources)
  const kept = limitTime(() =>
    sources.map(({ events, timezones }) => ({
      events: applyReplaceRules(applyRulesFilters(events, config.rules), config.replacements),
      timezones,
    }))
  )
  const calendar = new ICalCalendar({ name: config.name })
  for (const { events, timezones } of kept) {
    for (const event of events) calendar.createEvent(mapVEventToICalEventData(event, timezones))
  }
  return calendar.toString()
}

export interface PreviewEvent {
  uid: string
  /** Index in the calendar's sources. */
  source: number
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
  const sources = await loadSources(config.sources)
  const all = limitTime(() =>
    sources.flatMap((loaded, index) => {
      const kept = applyRulesFilters(loaded.events, config.rules)
      const replaced = applyReplaceRules(kept, config.replacements)
      // applyReplaceRules maps 1:1 in order, so pair source events with their rewritten copy.
      const keptBySource = new Map(kept.map((event, position) => [event, replaced[position]]))

      return loaded.events.map((event) => {
        const timezone = resolveEventTimezone(event, loaded.timezones)
        return {
          event,
          shown: keptBySource.get(event) ?? event,
          source: index,
          start: toInstant(event.start, timezone),
          end: event.end ? toInstant(event.end, timezone) : null,
          kept: keptBySource.has(event),
        }
      })
    })
  )
  const since = Date.now() - 24 * 60 * 60 * 1000

  const upcoming = all
    .filter(({ start, end }) => (end ?? start).getTime() >= since)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, PREVIEW_LIMIT)
    .map(({ event, shown, source: index, start, end, kept }): PreviewEvent => ({
      uid: event.uid,
      source: index,
      start: start.toISOString(),
      end: end?.toISOString() ?? null,
      allDay: Boolean(event.start.dateOnly),
      summary: toPlainText(shown.summary) ?? '',
      location: toPlainText(shown.location) ?? null,
      kept,
    }))

  return { total: all.length, kept: all.filter(({ kept }) => kept).length, events: upcoming }
}
