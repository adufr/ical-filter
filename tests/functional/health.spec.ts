import { test } from '@japa/runner'

test.group('Health', () => {
  test('reports readiness only after reaching PostgreSQL', async ({ client }) => {
    const response = await client.get('/health')

    response.assertStatus(200)
    response.assertHeader('cache-control', 'no-store')
    response.assertBody({ status: 'ok' })
  })
})
