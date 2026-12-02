import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'calendars'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.string('id', 16).primary()
      table.string('name', 200).notNullable()
      table.text('source_url').notNullable()
      table.boolean('source_public').notNullable().defaultTo(false)
      table.string('timezone', 64).nullable()
      table.jsonb('rules').notNullable().defaultTo('[]')
      table.jsonb('replacements').notNullable().defaultTo('[]')
      table.string('edit_key_hash', 64).notNullable()

      table.timestamp('created_at', { useTz: true }).notNullable()
      table.timestamp('updated_at', { useTz: true }).nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
