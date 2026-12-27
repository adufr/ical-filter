import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calendars'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.jsonb('sources').notNullable().defaultTo('[]')
    })
    this.schema.raw(
      `update calendars set sources = jsonb_build_array(jsonb_build_object('url', source_url, 'timezone', timezone))`
    )
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumns('source_url', 'timezone')
    })
  }

  /** Lossy: only the first source of a merged calendar fits the old columns. */
  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.text('source_url').nullable()
      table.string('timezone', 64).nullable()
    })
    this.schema.raw(
      `update calendars set source_url = sources->0->>'url', timezone = sources->0->>'timezone'`
    )
    this.schema.alterTable(this.tableName, (table) => {
      table.dropNullable('source_url')
      table.dropColumn('sources')
    })
  }
}
