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

/**
 * node-ical nests the changed occurrences of a series inside it. Lists them next to it instead, so
 * rules see each one; cancelled ones become exceptions of the series.
 */
function flattenSeries(event: VEvent): VEvent[] {
  const changed = [...new Set(Object.values(event.recurrences ?? {}))].map(
    (occurrence) => ({ ...occurrence, uid: event.uid }) as VEvent
  )
  // Without its series, a changed occurrence is both the event and its own only child.
  if (event.recurrenceid) return changed.length > 0 ? changed : [event]

  const isCancelled = ({ status }: VEvent) => status?.toUpperCase() === 'CANCELLED'
  const exceptions = changed
    .filter(isCancelled)
    .map(({ recurrenceid }) => [recurrenceid!.toISOString(), recurrenceid!])
  return [
    { ...event, exdate: { ...event.exdate, ...Object.fromEntries(exceptions) } },
    ...changed.filter((occurrence) => !isCancelled(occurrence)),
  ]
}

const flatten = (loaded: LoadedSource) => ({
  ...loaded,
  events: loaded.events.flatMap(flattenSeries),
})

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
      for (const occurrence of flattenSeries(event)) {
        own.push([event.uid, startOf(occurrence, loaded).getTime()])
      }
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
  if (sources.length === 1) {
    const only = await loadSource(sources[0])
    return [flatten(only)]
  }
  const loaded = await Promise.all(
    sources.map((config, index) =>
      loadSource(config).catch((error) => {
        const reason = error instanceof FetchIcsError ? error.message : 'Could not read it'
        throw new FetchIcsError(`Source ${index + 1}: ${reason}`)
      })
    )
  )
  return dedupeSources(loaded).map(flatten)
}

export async function renderFeed(config: CalendarConfig) {
  const sources = await loadSources(config.sources)
  const results = limitTime(() =>
    sources.map(({ events, timezones }) => {
      const kept = applyRulesFilters(events, config.rules)
      const keptSet = new Set(kept)
      return {
        events: applyReplaceRules(kept, config.replacements),
        // Otherwise the series would show the original in place of a filtered-out occurrence.
        dropped: events.filter((event) => event.recurrenceid && !keptSet.has(event)),
        timezones,
      }
    })
  )
  const calendar = new ICalCalendar({ name: config.name })
  for (const { events, dropped, timezones } of results) {
    const droppedByUid = Map.groupBy(dropped, ({ uid }) => uid)
    for (const event of events) {
      const excluded = droppedByUid.get(event.uid)?.map(({ recurrenceid }) => recurrenceid!)
      calendar.createEvent(mapVEventToICalEventData(event, { ...timezones, excluded }))
    }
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
const DAY_MS = 24 * 60 * 60 * 1000

/** The dates to preview for an event: a year of occurrences for a series. */
function occurrencesOf(event: VEvent, since: number) {
  if (!event.rrule) return [event]
  try {
    return (
      ical
        .expandRecurringEvent(event, {
          // A day early: dates without a timezone are only placed precisely afterwards.
          from: new Date(since - DAY_MS),
          to: new Date(since + 365 * DAY_MS),
          expandOngoing: true,
        })
        // Changed occurrences are listed as events of their own.
        .filter(({ isOverride }) => !isOverride)
    )
  } catch {
    // Rules that repeat every few seconds are refused by node-ical.
    return [event]
  }
}

/** Upcoming events (kept and dropped) so the page can show what the rules do. */
export async function previewFeed(config: FeedConfig) {
  const sources = await loadSources(config.sources)
  const since = Date.now() - DAY_MS
  let total = 0
  let keptTotal = 0
  const all = limitTime(() =>
    sources.flatMap((loaded, index) => {
      const kept = applyRulesFilters(loaded.events, config.rules)
      const replaced = applyReplaceRules(kept, config.replacements)
      // applyReplaceRules maps 1:1 in order, so pair source events with their rewritten copy.
      const keptBySource = new Map(kept.map((event, position) => [event, replaced[position]]))

      total += loaded.events.length
      keptTotal += kept.length

      return loaded.events.flatMap((event) => {
        const timezone = resolveEventTimezone(event, loaded.timezones)
        return occurrencesOf(event, since).map((occurrence) => ({
          event,
          shown: keptBySource.get(event) ?? event,
          source: index,
          start: toInstant(occurrence.start, timezone),
          end: occurrence.end ? toInstant(occurrence.end, timezone) : null,
          kept: keptBySource.has(event),
        }))
      })
    })
  )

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

  return { total, kept: keptTotal, events: upcoming }
}
