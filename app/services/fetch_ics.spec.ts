import { describe, expect, it } from 'vitest'

import { fetchIcs, isPrivateAddress } from './fetch_ics.js'

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '192.168.1.1',
    '172.20.0.1',
    '169.254.169.254',
    '::1',
    'fd00::1',
    '::ffff:127.0.0.1',
    'not-an-ip',
  ])('blocks %s', (address) => expect(isPrivateAddress(address)).toBe(true))

  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])('allows %s', (address) =>
    expect(isPrivateAddress(address)).toBe(false)
  )
})

describe('fetchIcs', () => {
  it('refuses loopback, localhost and non-http URLs', async () => {
    await expect(fetchIcs('http://127.0.0.1:3333/')).rejects.toThrow(/private/)
    await expect(fetchIcs('http://localhost:3333/')).rejects.toThrow(/private/)
    await expect(fetchIcs('http://[::1]/')).rejects.toThrow(/private/)
    await expect(fetchIcs('file:///etc/passwd')).rejects.toThrow(/http/)
  })
})
