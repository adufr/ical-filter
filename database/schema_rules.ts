import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    calendars: {
      columns: {
        sources: {
          imports: [{ source: '#calendar_types', typeImports: ['CalendarSource'] }],
          tsType: 'CalendarSource[]',
          decorator: '@column({ prepare: (value) => JSON.stringify(value) })',
        },
        rules: {
          imports: [{ source: '#calendar_types', typeImports: ['Rule'] }],
          tsType: 'Rule[]',
          // pg would send a JS array as a Postgres array, not JSON.
          decorator: '@column({ prepare: (value) => JSON.stringify(value) })',
        },
        replacements: {
          imports: [{ source: '#calendar_types', typeImports: ['ReplaceRule'] }],
          tsType: 'ReplaceRule[]',
          decorator: '@column({ prepare: (value) => JSON.stringify(value) })',
        },
      },
    },
  },
} satisfies SchemaRules
