import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Calendar from '#models/calendar'
import { source } from '#services/calendar_feed'
import { fetchIcs } from '#services/fetch_ics'

const SOURCE_URL = 'https://example.com/secret-token/basic.ics'
const FIXTURE = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//test//EN
BEGIN:VEVENT
UID:keep-1
DTSTART:20990101T100000Z
DTEND:20990101T110000Z
SUMMARY:Team Meeting
LOCATION:Cafeteria
END:VEVENT
BEGIN:VEVENT
UID:drop-1
DTSTART:20990102T100000Z
DTEND:20990102T110000Z
SUMMARY:Dentist
END:VEVENT
END:VCALENDAR`

const payload = {
  name: 'Work only',
  url: SOURCE_URL,
  timezone: '',
  sourcePublic: false,
  rules: [
    { f: 's', t: 'c', cs: false, v: 'team' },
    { f: 'l', t: 'c', cs: false, v: 'cafeteria' },
  ],
  replacements: [{ f: 's', cs: true, from: 'Team', to: 'Squad' }],
}

async function createCalendar(overrides: Partial<Calendar> = {}) {
  const calendar = new Calendar()
  calendar.merge({
    name: payload.name,
    sourceUrl: SOURCE_URL,
    sourcePublic: false,
    rules: payload.rules as Calendar['rules'],
    replacements: payload.replacements as Calendar['replacements'],
    ...overrides,
  })
  const key = calendar.issueEditKey()
  await calendar.save()
  return { calendar, key }
}

test.group('Calendars', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())
  group.each.setup(() => {
    source.fetch = async () => FIXTURE
    return () => {
      source.fetch = fetchIcs
    }
  })

  test('create redirects to the edit page with a one-time key', async ({ client, assert }) => {
    const response = await client
      .post('/calendars')
      .json(payload)
      .header('x-inertia', 'true')
      .withCsrfToken()
      .redirects(0)

    response.assertStatus(302)
    const location = response.header('location') ?? ''
    const match = location.match(/^\/c\/([\w-]+)\/edit\?key=([\w-]+)&created=1$/)
    assert.isNotNull(match)

    const calendar = await Calendar.findOrFail(match![1])
    assert.equal(calendar.sourceUrl, SOURCE_URL)
    assert.deepEqual(calendar.rules, payload.rules as Calendar['rules'])
    assert.isTrue(calendar.canEditWith(match![2]))
    assert.notInclude(calendar.editKeyHash, match![2])
  })

  test('create answers JSON with the key for the v1 import', async ({ client, assert }) => {
    const response = await client.post('/calendars').json(payload).withCsrfToken()
    response.assertStatus(200)
    const calendar = await Calendar.findOrFail(response.body().id)
    assert.isTrue(calendar.canEditWith(response.body().key))
  })

  test('feed keeps matching events once and applies replacements', async ({ client, assert }) => {
    const { calendar } = await createCalendar()
    const response = await client.get(`/c/${calendar.id}.ics`)

    response.assertStatus(200)
    assert.include(response.header('content-type'), 'text/calendar')
    assert.include(response.text(), 'SUMMARY:Squad Meeting')
    assert.notInclude(response.text(), 'Dentist')
    // matches both rules but must appear once
    assert.equal(response.text().split('BEGIN:VEVENT').length - 1, 1)
  })

  test('public page hides the source URL unless the owner made it public', async ({
    client,
    assert,
  }) => {
    const { calendar } = await createCalendar()
    const hidden = await client.get(`/c/${calendar.id}`).withInertia()
    hidden.assertStatus(200)
    assert.notInclude(JSON.stringify(hidden.body()), 'secret-token')

    await calendar.merge({ sourcePublic: true }).save()
    const shown = await client.get(`/c/${calendar.id}`).withInertia()
    assert.include(JSON.stringify(shown.body()), 'secret-token')
  })

  test('lookup returns public summaries only', async ({ client, assert }) => {
    const { calendar } = await createCalendar()
    const response = await client.get(`/api/calendars?ids=${calendar.id},missing`)
    response.assertStatus(200)
    assert.lengthOf(response.body(), 1)
    assert.isNull(response.body()[0].sourceUrl)
  })

  test('edit page requires the right key', async ({ client, assert }) => {
    const { calendar, key } = await createCalendar()

    const wrong = await client.get(`/c/${calendar.id}/edit?key=nope`).redirects(0)
    wrong.assertStatus(302)
    wrong.assertHeader('location', `/c/${calendar.id}`)

    const right = await client.get(`/c/${calendar.id}/edit?key=${key}`).withInertia()
    right.assertStatus(200)
    assert.include(JSON.stringify(right.body()), 'secret-token')
  })

  test('update and delete require the right key', async ({ client, assert }) => {
    const { calendar, key } = await createCalendar()

    const forbidden = await client
      .put(`/c/${calendar.id}`)
      .json({ ...payload, name: 'Hijacked', key: 'nope' })
      .withCsrfToken()
    forbidden.assertStatus(403)

    const ok = await client
      .put(`/c/${calendar.id}`)
      .json({ ...payload, name: 'Renamed', key })
      .withCsrfToken()
      .redirects(0)
    ok.assertStatus(302)
    await calendar.refresh()
    assert.equal(calendar.name, 'Renamed')

    const deniedDelete = await client
      .delete(`/c/${calendar.id}`)
      .json({ key: 'nope' })
      .withCsrfToken()
    deniedDelete.assertStatus(403)

    const deleted = await client
      .delete(`/c/${calendar.id}`)
      .json({ key })
      .withCsrfToken()
      .redirects(0)
    deleted.assertStatus(302)
    assert.isNull(await Calendar.find(calendar.id))
  })

  test('preview flags kept and dropped events', async ({ client, assert }) => {
    const response = await client.post('/preview').json({
      url: SOURCE_URL,
      rules: payload.rules,
      replacements: payload.replacements,
    })
    response.assertStatus(200)
    assert.equal(response.body().total, 2)
    assert.equal(response.body().kept, 1)
    assert.deepEqual(
      response
        .body()
        .events.map((event: { summary: string; kept: boolean }) => [event.summary, event.kept]),
      [
        ['Squad Meeting', true],
        ['Dentist', false],
      ]
    )
  })

  test('preview of a saved calendar does not need its source URL', async ({ client, assert }) => {
    const { calendar } = await createCalendar()
    const response = await client.post('/preview').json({ id: calendar.id })
    response.assertStatus(200)
    assert.equal(response.body().kept, 1)
  })

  test('legacy v1 feed URLs keep working', async ({ client, assert }) => {
    const params = new URLSearchParams({ name: 'Legacy', url: SOURCE_URL })
    params.append('rules', JSON.stringify(payload.rules[0]))
    const response = await client.get(`/api/ical?${params}`)

    response.assertStatus(200)
    assert.include(response.text(), 'SUMMARY:Team Meeting')
    assert.include(response.text(), 'X-WR-CALNAME:Legacy')
    assert.notInclude(response.text(), 'Dentist')
  })

  test('legacy feed rejects bad parameters', async ({ client }) => {
    const response = await client.get('/api/ical?name=x&url=file:///etc/passwd')
    response.assertStatus(400)
  })

  test('v1 page URLs redirect to their v2 equivalents', async ({ client }) => {
    const edit = await client.get('/edit/some-v1-id').redirects(0)
    edit.assertStatus(302)
    edit.assertHeader('location', '/calendars')

    const create = await client.get('/calendars/create').redirects(0)
    create.assertHeader('location', '/calendars/new')
  })

  test('unknown calendar id is a 404', async ({ client }) => {
    const response = await client.get('/c/doesnotexist.ics')
    response.assertStatus(404)
  })
})
