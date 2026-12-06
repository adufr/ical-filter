import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { CalendarSchema } from '#database/schema'
import { beforeCreate } from '@adonisjs/lucid/orm'
import type { CalendarConfig } from '#calendar_types'

const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')

export default class Calendar extends CalendarSchema {
  static selfAssignPrimaryKey = true

  @beforeCreate()
  static assignId(calendar: Calendar) {
    calendar.id ??= randomBytes(16).toString('base64url')
  }

  /** Sets a fresh edit key and returns it: the only time the plain key exists. */
  issueEditKey() {
    const key = randomBytes(24).toString('base64url')
    this.editKeyHash = hashKey(key)
    return key
  }

  canEditWith(key: unknown) {
    if (typeof key !== 'string' || key.length === 0) return false
    return timingSafeEqual(Buffer.from(hashKey(key)), Buffer.from(this.editKeyHash))
  }

  get config(): CalendarConfig {
    return {
      name: this.name,
      url: this.sourceUrl,
      timezone: this.timezone ?? undefined,
      rules: this.rules,
      replacements: this.replacements,
    }
  }

  /** What anyone holding the id may see. The source URL often embeds a private token. */
  toPublic() {
    return {
      id: this.id,
      name: this.name,
      timezone: this.timezone,
      rules: this.rules,
      replacements: this.replacements,
      sourceUrl: this.sourcePublic ? this.sourceUrl : null,
      updatedAt: (this.updatedAt ?? this.createdAt).toISO(),
    }
  }

  toOwner() {
    return { ...this.toPublic(), sourceUrl: this.sourceUrl, sourcePublic: this.sourcePublic }
  }
}
