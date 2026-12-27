import { lookup } from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { BlockList, isIP, type LookupFunction } from 'node:net'

const MAX_BYTES = 10 * 1024 * 1024
const TIMEOUT_MS = 10_000
const MAX_REDIRECTS = 3

export const USER_AGENT = 'iCalFilter (+https://ical-filter.arthurdufour.dev)'

export class FetchIcsError extends Error {}

// Source URLs come from anonymous users: never let them reach our own network.
const privateRanges = new BlockList()
for (const [net, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
  ['224.0.0.0', 3],
] as const) {
  privateRanges.addSubnet(net, prefix, 'ipv4')
}
for (const [net, prefix] of [
  ['::', 127],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  privateRanges.addSubnet(net, prefix, 'ipv6')
}

export function isPrivateAddress(address: string) {
  const mapped = address.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped) return privateRanges.check(mapped[1], 'ipv4')
  const family = isIP(address)
  if (family === 0) return true
  return privateRanges.check(address, family === 4 ? 'ipv4' : 'ipv6')
}

// Validates the address the socket will actually connect to, so DNS rebinding can't sneak past.
const safeLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '', 0)
    const list = addresses as { address: string; family: number }[]
    const blocked = list.find(({ address }) => isPrivateAddress(address))
    if (blocked || list.length === 0) {
      return callback(new FetchIcsError('Refusing to fetch a private address'), '', 0)
    }
    if (options.all) return callback(null, list as never)
    callback(null, list[0].address, list[0].family)
  })
}

function get(url: URL, redirectsLeft: number): Promise<string> {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return Promise.reject(new FetchIcsError('Only http(s) URLs are supported'))
  }
  if (
    isIP(url.hostname.replace(/^\[|\]$/g, '')) &&
    isPrivateAddress(url.hostname.replace(/^\[|\]$/g, ''))
  ) {
    return Promise.reject(new FetchIcsError('Refusing to fetch a private address'))
  }

  const client = url.protocol === 'https:' ? https : http
  return new Promise((resolve, reject) => {
    const request = client.get(
      url,
      {
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: {
          'user-agent': USER_AGENT,
          'accept': 'text/calendar, */*',
        },
      },
      (response) => {
        const status = response.statusCode ?? 0
        if (status >= 300 && status < 400 && response.headers.location) {
          response.resume()
          if (redirectsLeft === 0) return reject(new FetchIcsError('Too many redirects'))
          return resolve(get(new URL(response.headers.location, url), redirectsLeft - 1))
        }
        if (status === 508) {
          response.resume()
          return reject(new FetchIcsError('A merged calendar cannot be a source of another one'))
        }
        if (status < 200 || status >= 300) {
          response.resume()
          return reject(new FetchIcsError(`Source calendar answered HTTP ${status}`))
        }

        const chunks: Buffer[] = []
        let size = 0
        response.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > MAX_BYTES) {
            request.destroy(new FetchIcsError('Source calendar is too large'))
            return
          }
          chunks.push(chunk)
        })
        response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
        response.on('error', reject)
      }
    )
    request.on('timeout', () => request.destroy(new FetchIcsError('Source calendar timed out')))
    // Node's messages contain the host, and this one is shown to people who can't see the source.
    request.on('error', (error) =>
      reject(
        error instanceof FetchIcsError ? error : new FetchIcsError('Could not reach the source')
      )
    )
  })
}

export function fetchIcs(url: string) {
  return get(new URL(url), MAX_REDIRECTS)
}
