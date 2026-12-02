# iCalFilter

Filter and rename events from any iCalendar feed, then share the result under a short link
(`/c/:id.ics`) that anyone can subscribe to or duplicate. No accounts: saving a calendar returns
a private edit link.

Stack: AdonisJS 7 + Inertia + Vue 3 + Nuxt UI 4 + PostgreSQL.

## Develop

```sh
cp .env.example .env && node ace generate:key
docker compose up -d          # postgres (5452) and postgres-test (5453)
pnpm install
node ace migration:run
pnpm dev                      # http://localhost:3333
```

`pnpm check` runs format, lint, typecheck, tests (Japa against postgres-test + Vitest) and the build.

## Notes

- `GET /api/ical?name=…&url=…&rules=…` is the v1 feed format. It must keep working: existing
  subscriptions point at it.
- Source URLs are fetched through `app/services/fetch_ics.ts`, which refuses private and loopback
  addresses (checked at connect time, redirects included).
- The source URL of a saved calendar is only shown to its owner unless they make it public.
