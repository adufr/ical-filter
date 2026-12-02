import limiter from '@adonisjs/limiter/services/main'

export const writeThrottle = limiter.define('write', (ctx) =>
  limiter.allowRequests(30).every('1 minute').usingKey(`write:ip:${ctx.request.ip()}`)
)

// Preview and legacy feed both fetch a remote URL, so cap them per IP.
export const fetchThrottle = limiter.define('fetch', (ctx) =>
  limiter.allowRequests(60).every('1 minute').usingKey(`fetch:ip:${ctx.request.ip()}`)
)
