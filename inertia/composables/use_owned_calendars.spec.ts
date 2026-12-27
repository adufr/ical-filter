import { afterEach, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { useOwnedCalendars } from './use_owned_calendars'

afterEach(() => vi.unstubAllGlobals())

it('imports v1 calendars in the format the server expects', async () => {
  const fetch = vi.fn(async () => Response.json({ id: 'new-id', key: 'new-key' }))
  vi.stubGlobal('fetch', fetch)
  const { v1, keyFor, importV1 } = useOwnedCalendars()
  v1.value = [{ name: 'Old', url: 'https://example.com/a.ics', timezone: 'Europe/Paris' }]
  await nextTick()

  expect(await importV1()).toBe(0)

  const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
  expect(JSON.parse(String(init.body)).sources).toEqual([
    { url: 'https://example.com/a.ics', timezone: 'Europe/Paris' },
  ])
  expect(v1.value).toEqual([])
  expect(keyFor('new-id')).toBe('new-key')
})
