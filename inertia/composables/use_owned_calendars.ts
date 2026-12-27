import { useLocalStorage } from '@vueuse/core'
import { postJson } from '~/utils/calendars'

interface OwnedCalendar {
  id: string
  key: string
}

// v1 kept full calendars in localStorage under "calendars"; same origin, so we can still read them.
interface V1Calendar {
  name: string
  url: string
  timezone?: string
  rules?: unknown[]
  replacements?: unknown[]
}

export function useOwnedCalendars() {
  const owned = useLocalStorage<OwnedCalendar[]>('ical-filter:owned', [])
  const v1 = useLocalStorage<V1Calendar[]>('calendars', [])

  function remember(id: string, key: string) {
    owned.value = [{ id, key }, ...owned.value.filter((entry) => entry.id !== id)]
  }

  function forget(id: string) {
    owned.value = owned.value.filter((entry) => entry.id !== id)
  }

  const keyFor = (id: string) => owned.value.find((entry) => entry.id === id)?.key ?? null

  /** Saves each v1 calendar server-side; the ones that fail validation stay in v1 storage. */
  async function importV1() {
    const pending = [...v1.value]
    const failed: V1Calendar[] = []
    while (pending.length > 0) {
      const calendar = pending.shift()!
      try {
        const { id, key } = await postJson<OwnedCalendar>('/calendars', {
          name: calendar.name,
          sources: [{ url: calendar.url, timezone: calendar.timezone ?? '' }],
          rules: calendar.rules ?? [],
          replacements: calendar.replacements ?? [],
          sourcePublic: false,
        })
        remember(id, key)
      } catch {
        failed.push(calendar)
      }
      // Persist after each one so a closed tab mid-import doesn't re-import (and duplicate) on retry.
      v1.value = [...failed, ...pending]
    }
    return failed.length
  }

  return { owned, v1, remember, forget, keyFor, importV1 }
}
