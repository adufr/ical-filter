import type { ICalEventData } from 'ical-generator'
import { DateTime } from 'luxon'
import type { DateWithTimeZone, ParameterValue, VCalendar, VEvent } from 'node-ical'

type ExportTimezoneOptions = {
  fallbackTimezone?: string
  sourceTimezone?: string
}

type MapOptions = ExportTimezoneOptions & {
  /** Occurrences to leave out of a series, on top of its own exceptions. */
  excluded?: DateWithTimeZone[]
}

function toPlainText(value: ParameterValue | undefined) {
  return typeof value === 'string' ? value : value?.val
}

function isUtcTimezone(timezone?: string) {
  if (!timezone) return false

  const lowerCaseTimezone = timezone.toLowerCase()
  return (
    lowerCaseTimezone === 'utc' ||
    lowerCaseTimezone === 'etc/utc' ||
    lowerCaseTimezone === 'etc/gmt'
  )
}

const ianaTimezoneValidationCache = new Map<string, boolean>()

function hasValidIanaTimezone(timezone: string) {
  const cached = ianaTimezoneValidationCache.get(timezone)
  if (cached !== undefined) return cached

  let valid: boolean
  try {
    Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(new Date())
    valid = true
  } catch {
    valid = false
  }

  ianaTimezoneValidationCache.set(timezone, valid)
  return valid
}

const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>()

function getDateTimeFormatter(timezone: string) {
  let formatter = dateTimeFormatCache.get(timezone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
    dateTimeFormatCache.set(timezone, formatter)
  }
  return formatter
}

function toCalendarDateInTimezone(date: Date, timezone: string) {
  const parts = Object.fromEntries(
    getDateTimeFormatter(timezone)
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value])
  )

  return new Date(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  )
}

function toAllDayCalendarDate(date: Date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
}

function toFloatingCalendarDate(date: Date) {
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds()
    )
  )
}

function toTimedCalendarDate(date: Date, timezone?: string) {
  if (!timezone || isUtcTimezone(timezone)) {
    return date
  }

  if (!hasValidIanaTimezone(timezone)) {
    return date
  }

  return toCalendarDateInTimezone(date, timezone)
}

export function getSourceCalendarTimezone(vcalendar?: VCalendar) {
  return vcalendar?.['WR-TIMEZONE']
}

export function resolveEventTimezone(event: VEvent, options: ExportTimezoneOptions = {}) {
  return event.start.tz ?? event.end?.tz ?? options.sourceTimezone ?? options.fallbackTimezone
}

/** The real moment of an event date. node-ical reads dates without a timezone as server-local. */
export function toInstant(date: DateWithTimeZone, timezone?: string) {
  if (date.dateOnly) return toAllDayCalendarDate(date)
  if (date.tz || !timezone || !hasValidIanaTimezone(timezone)) return date
  return DateTime.fromJSDate(date).setZone(timezone, { keepLocalTime: true }).toJSDate()
}

const LOCAL_FORMAT = "yyyyMMdd'T'HHmmss"

/** The RRULE and EXDATE lines of a series. shortcut: RDATE is not exported, add it if a feed needs it. */
function toRecurrenceLines(event: VEvent, timezone?: string, excluded: DateWithTimeZone[] = []) {
  let rule = event
    .rrule!.toString()
    .split('\n')
    .find((line) => line.startsWith('RRULE:'))!

  if (!event.start.tz && !event.start.dateOnly) {
    // The end date is in the event's own time, but node-ical always writes it as UTC.
    rule = rule.replace(/UNTIL=(\d{8}T\d{6})Z/, (written, value: string) => {
      if (!timezone) return `UNTIL=${value}`
      const end = DateTime.fromFormat(value, LOCAL_FORMAT, { zone: timezone })
      return end.isValid ? `UNTIL=${end.toUTC().toFormat(LOCAL_FORMAT)}Z` : written
    })
  }

  // node-ical lists the same exception under several keys.
  const dates = new Map(
    [...Object.values(event.exdate ?? {}), ...excluded].map((date) => [date.getTime(), date])
  )
  const exceptions = Array.from(dates.values(), (date) => {
    if (date.dateOnly) return `EXDATE;VALUE=DATE:${DateTime.fromJSDate(date).toFormat('yyyyMMdd')}`
    if (!timezone) return `EXDATE:${DateTime.fromJSDate(date).toFormat(LOCAL_FORMAT)}`
    return `EXDATE:${DateTime.fromJSDate(toInstant(date, timezone)).toUTC().toFormat(LOCAL_FORMAT)}Z`
  })
  return [rule, ...exceptions].join('\n')
}

/** An occurrence's original date, in the timezone its replacement is written in. */
function toRecurrenceId(date: DateWithTimeZone, timezone?: string) {
  if (date.dateOnly) return toAllDayCalendarDate(date)
  if (!timezone) return toFloatingCalendarDate(date)
  return date.tz ? toTimedCalendarDate(date, timezone) : date
}

export function mapVEventToICalEventData(event: VEvent, options: MapOptions = {}): ICalEventData {
  const isAllDay = Boolean(event.start.dateOnly)
  const timezone = isAllDay ? undefined : resolveEventTimezone(event, options)
  const isFloating = !isAllDay && !timezone
  const start = isAllDay
    ? toAllDayCalendarDate(event.start)
    : isFloating
      ? toFloatingCalendarDate(event.start)
      : toTimedCalendarDate(event.start, event.start.tz)

  const mappedEvent: ICalEventData = {
    id: event.uid,
    start,
    summary: toPlainText(event.summary) ?? '',
    description: toPlainText(event.description),
    location: toPlainText(event.location),
    stamp: event.dtstamp,
    created: event.created,
    lastModified: event.lastmodified,
    recurrenceId: event.recurrenceid && toRecurrenceId(event.recurrenceid, timezone),
    repeating: event.rrule && toRecurrenceLines(event, timezone, options.excluded),
    url: event.url,
  }

  if (event.end) {
    const end = isAllDay
      ? toAllDayCalendarDate(event.end)
      : isFloating
        ? toFloatingCalendarDate(event.end)
        : toTimedCalendarDate(event.end, event.end.tz ?? event.start.tz)

    mappedEvent.end = end
  }

  if (isAllDay) {
    mappedEvent.allDay = true
    return mappedEvent
  }

  if (timezone) {
    mappedEvent.timezone = timezone
  } else {
    mappedEvent.floating = true
  }

  return mappedEvent
}
