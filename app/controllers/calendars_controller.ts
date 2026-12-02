import type { HttpContext } from '@adonisjs/core/http'
import Calendar from '#models/calendar'
import { previewFeed, renderFeed } from '#services/calendar_feed'
import { FetchIcsError } from '#services/fetch_ics'
import { calendarSchema, legacyQuerySchema, validate } from '#validators/calendar'
import { z } from 'zod'

const previewSchema = z.union([
  z.object({ id: z.string().max(16) }),
  calendarSchema.pick({ url: true, timezone: true, rules: true, replacements: true }),
])

function sendIcs(response: HttpContext['response'], ics: string) {
  response.header('content-type', 'text/calendar; charset=utf-8')
  return response.send(ics)
}

export default class CalendarsController {
  async index({ inertia }: HttpContext) {
    return inertia.render('calendars/index', {})
  }

  /** Public summaries for the ids the browser remembers. */
  async lookup({ request }: HttpContext) {
    const ids = String(request.input('ids', '')).split(',').filter(Boolean).slice(0, 100)
    if (ids.length === 0) return []
    const calendars = await Calendar.query().whereIn('id', ids)
    return calendars.map((calendar) => calendar.toPublic())
  }

  async create({ inertia, request }: HttpContext) {
    const from = await Calendar.find(String(request.input('from', '')))
    return inertia.render('calendars/form', {
      calendar: null,
      editKey: null,
      created: false,
      duplicateOf: from ? from.toPublic() : null,
    })
  }

  async store({ request, response }: HttpContext) {
    const data = validate(calendarSchema, request.all())
    const calendar = new Calendar()
    calendar.merge({
      name: data.name,
      sourceUrl: data.url,
      sourcePublic: data.sourcePublic,
      timezone: data.timezone ?? null,
      rules: data.rules,
      replacements: data.replacements,
    })
    const key = calendar.issueEditKey()
    await calendar.save()
    // The v1 import posts with fetch() and needs the key back; the form is an Inertia visit.
    if (!request.header('x-inertia')) return { id: calendar.id, key }
    return response.redirect(`/c/${calendar.id}/edit?key=${key}&created=1`)
  }

  async show({ params, inertia }: HttpContext) {
    const calendar = await Calendar.findOrFail(params.id)
    return inertia.render('calendars/show', { calendar: calendar.toPublic() })
  }

  async edit({ params, request, inertia, response, session }: HttpContext) {
    const calendar = await Calendar.findOrFail(params.id)
    const key = request.input('key')
    if (!calendar.canEditWith(key)) {
      session.flash('error', 'This edit link is not valid.')
      return response.redirect(`/c/${calendar.id}`)
    }
    return inertia.render('calendars/form', {
      calendar: calendar.toOwner(),
      editKey: key as string,
      created: request.input('created') === '1',
      duplicateOf: null,
    })
  }

  async update({ params, request, response, session }: HttpContext) {
    const calendar = await Calendar.findOrFail(params.id)
    const key = request.input('key')
    if (!calendar.canEditWith(key)) return response.forbidden({ error: 'Invalid edit key' })

    const data = validate(calendarSchema, request.all())
    await calendar
      .merge({
        name: data.name,
        sourceUrl: data.url,
        sourcePublic: data.sourcePublic,
        timezone: data.timezone ?? null,
        rules: data.rules,
        replacements: data.replacements,
      })
      .save()
    session.flash('success', 'Calendar saved')
    return response.redirect(`/c/${calendar.id}/edit?key=${key}`)
  }

  async destroy({ params, request, response, session }: HttpContext) {
    const calendar = await Calendar.findOrFail(params.id)
    if (!calendar.canEditWith(request.input('key'))) {
      return response.forbidden({ error: 'Invalid edit key' })
    }
    await calendar.delete()
    session.flash('success', 'Calendar deleted')
    return response.redirect('/calendars')
  }

  async feed({ params, response }: HttpContext) {
    const calendar = await Calendar.findOrFail(params.id)
    try {
      return sendIcs(response, await renderFeed(calendar.config))
    } catch (error) {
      return response.badGateway(error instanceof FetchIcsError ? error.message : 'Invalid source')
    }
  }

  /** v1 URLs carry the whole config in the query string. Existing subscriptions depend on it. */
  async legacyFeed({ request, response }: HttpContext) {
    const result = legacyQuerySchema.safeParse(request.qs())
    if (!result.success) return response.badRequest('Invalid calendar parameters')
    try {
      return sendIcs(response, await renderFeed(result.data))
    } catch (error) {
      return response.badGateway(error instanceof FetchIcsError ? error.message : 'Invalid source')
    }
  }

  async preview({ request, response }: HttpContext) {
    const parsed = previewSchema.safeParse(request.body())
    if (!parsed.success) return response.unprocessableEntity({ error: 'Invalid calendar' })

    let config
    if ('id' in parsed.data) {
      const calendar = await Calendar.find(parsed.data.id)
      if (!calendar) return response.notFound({ error: 'Calendar not found' })
      config = calendar.config
    } else {
      config = parsed.data
    }

    try {
      return await previewFeed(config)
    } catch (error) {
      const message =
        error instanceof FetchIcsError ? error.message : 'Could not read this calendar'
      return response.unprocessableEntity({ error: message })
    }
  }
}
