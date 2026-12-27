import { type ReplaceRule, type Rule, ruleFields, ruleTypes } from '#calendar_types'

export const fieldOptions = [
  { label: 'Title', value: ruleFields.summary },
  { label: 'Description', value: ruleFields.description },
  { label: 'Location', value: ruleFields.location },
]

export const typeOptions = [
  { label: 'contains', value: ruleTypes.contains },
  { label: 'is', value: ruleTypes.equals },
  { label: 'is not', value: ruleTypes.notEquals },
  { label: 'starts with', value: ruleTypes.startsWith },
  { label: 'ends with', value: ruleTypes.endsWith },
  { label: 'matches regex', value: ruleTypes.regex },
]

// Written out in full so Tailwind finds the classes. One per source (MAX_SOURCES).
const sourceColors = [
  'bg-violet-500',
  'bg-amber-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-rose-500',
  'bg-indigo-500',
  'bg-lime-500',
  'bg-fuchsia-500',
  'bg-teal-500',
  'bg-orange-500',
]
export const sourceColor = (index: number) => sourceColors[index % sourceColors.length]

const label = (options: { label: string; value: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value

export function describeRule(rule: Rule) {
  return `${label(fieldOptions, rule.f)} ${label(typeOptions, rule.t)} “${rule.v}”`
}

export function describeReplacement(replacement: ReplaceRule) {
  return `In ${label(fieldOptions, replacement.f).toLowerCase()}, replace “${replacement.from}” with “${replacement.to}”`
}

export function calendarLinks(id: string, name: string) {
  const origin = window.location.origin
  const feed = `${origin}/c/${id}.ics`
  const webcal = feed.replace(/^https?:/, 'webcal:')
  return {
    page: `${origin}/c/${id}`,
    feed,
    webcal,
    google: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`,
    outlook: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feed)}&name=${encodeURIComponent(name)}`,
  }
}

function xsrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

/** JSON POST outside Inertia (preview, v1 import). Throws with the server's message on failure. */
export async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'accept': 'application/json',
      'x-xsrf-token': xsrfToken(),
    },
    body: JSON.stringify(body),
    signal,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? 'Request failed')
  return data as T
}
