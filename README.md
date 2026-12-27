# iCalFilter

Merge up to 10 iCalendar feeds, filter and rename their events, then share the result under a short
link (`/c/:id.ics`) that anyone can subscribe to or duplicate. No accounts: saving a calendar returns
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
- The source URLs of a saved calendar are only shown to its owner unless they make them public.
- Merging: a source's timezone only applies to events that have none. An event with the same UID and
  start in two sources is kept once. If one source fails, the whole feed answers 502 so calendar apps
  keep their last copy. A merged calendar can't be a source of another calendar (it answers 508).
