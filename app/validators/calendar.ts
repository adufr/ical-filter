import { errors as vineErrors } from '@vinejs/vine'
import { z } from 'zod'
import { MAX_SOURCES, ruleFields, ruleTypes } from '#calendar_types'

function isValidIanaTimezone(value: string) {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: value }).format(new Date())
    return true
  } catch {
    return false
  }
}

export const stringToJSONSchema = z
  .string()
  .transform((str, ctx): z.infer<ReturnType<typeof JSON.parse>> => {
    try {
      return JSON.parse(str)
    } catch {
      ctx.addIssue({ code: 'custom', message: 'Invalid JSON' })
      return z.NEVER
    }
  })

export const ruleSchema = z.object({
  f: z.enum(ruleFields),
  t: z.enum(ruleTypes),
  cs: z.boolean(),
  v: z.string().max(500),
})

export const replaceRuleSchema = z.object({
  f: z.enum(ruleFields),
  cs: z.boolean(),
  from: z.string().max(500),
  to: z.string().max(500),
})

export const timezoneSchema = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .pipe(z.string().refine(isValidIanaTimezone, 'Invalid IANA timezone').optional())

// webcal:// is what most calendar apps hand out; it is plain https underneath.
export const sourceUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .transform((value) => value.replace(/^webcals?:\/\//i, 'https://'))
  .pipe(z.url({ protocol: /^https?$/, error: 'Must be an http(s) or webcal URL' }))

export const sourceSchema = z.object({
  url: sourceUrlSchema,
  // Adonis' bodyparser turns empty strings into null.
  timezone: timezoneSchema.nullish().transform((value) => value ?? null),
})

export const calendarSchema = z.object({
  name: z.string().trim().min(1).max(200),
  sources: z.array(sourceSchema).min(1).max(MAX_SOURCES),
  sourcePublic: z.boolean().default(false),
  rules: z.array(ruleSchema).max(50).default([]),
  replacements: z.array(replaceRuleSchema).max(50).default([]),
})

export type CalendarInput = z.output<typeof calendarSchema>

/** Query string of the v1 feed URLs (`/api/ical?name=…&url=…&rules=…`). */
const oneOrMany = <T extends z.ZodType>(schema: T) =>
  z
    .union([schema, z.array(schema)])
    .optional()
    .transform((value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]))

export const legacyQuerySchema = z.object({
  name: z.string(),
  url: sourceUrlSchema,
  timezone: timezoneSchema.optional(),
  rules: oneOrMany(stringToJSONSchema.pipe(ruleSchema)),
  replacements: oneOrMany(stringToJSONSchema.pipe(replaceRuleSchema)),
})

/** Parses with zod, but fails like VineJS so Adonis flashes field errors back to the Inertia form. */
export function validate<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  throw new vineErrors.E_VALIDATION_ERROR(
    result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
      rule: issue.code,
    }))
  )
}
