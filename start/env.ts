/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

const env = await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string(),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),
  LIMITER_STORE: Env.schema.enum(['memory', 'database'] as const),

  // Database
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),
})

const urlVariables = ['APP_URL'] as const

for (const variable of urlVariables) {
  const value = env.get(variable)
  if (!value) continue
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${variable} must be an absolute HTTP(S) URL`)
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`${variable} must use HTTP or HTTPS`)
  }
  if (env.get('NODE_ENV') === 'production' && url.protocol !== 'https:') {
    throw new Error(`${variable} must use HTTPS in production`)
  }
}

export default env
