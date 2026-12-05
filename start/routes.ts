import db from '@adonisjs/lucid/services/db'
import router from '@adonisjs/core/services/router'
import { fetchThrottle, writeThrottle } from '#start/limiter'

const CalendarsController = () => import('#controllers/calendars_controller')

router.get('/health', async ({ response }) => {
  await db.rawQuery('select 1')
  response.header('Cache-Control', 'no-store')
  return response.ok({ status: 'ok' })
})

router.on('/').renderInertia('landing', {}).as('landing')

router.get('/calendars', [CalendarsController, 'index']).as('calendars.index')
router.get('/calendars/new', [CalendarsController, 'create']).as('calendars.create')
router.post('/calendars', [CalendarsController, 'store']).use(writeThrottle).as('calendars.store')
router.get('/api/calendars', [CalendarsController, 'lookup']).as('calendars.lookup')
router.post('/preview', [CalendarsController, 'preview']).use(fetchThrottle).as('preview')

// Feeds are polled by calendar servers (one Google IP serves many users), so no per-IP throttle.
router.get('/c/:id.ics', [CalendarsController, 'feed']).as('calendars.feed')
router.get('/api/ical', [CalendarsController, 'legacyFeed']).as('legacyFeed')
// v1 bookmarks: its ids were browser-local, so send people to the list where the import lives.
router.get('/edit/:id', ({ response }) => response.redirect('/calendars'))
router.get('/calendars/create', ({ response }) => response.redirect('/calendars/new'))

router.get('/c/:id', [CalendarsController, 'show']).as('calendars.show')
router.get('/c/:id/edit', [CalendarsController, 'edit']).as('calendars.edit')
router.put('/c/:id', [CalendarsController, 'update']).use(writeThrottle).as('calendars.update')
router.delete('/c/:id', [CalendarsController, 'destroy']).use(writeThrottle).as('calendars.destroy')
