/**
 * 根路由测试
 * @module test/routes/root
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'

describe('Root Route', () => {
  let app: FastifyInstance

  before(async () => {
    app = await build()
  })

  after(async () => {
    await app.close()
  })

  /**
   * 测试根路由返回健康状态
   */
  it('should return health check status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/'
    })

    assert.strictEqual(response.statusCode, 200)

    const payload = JSON.parse(response.payload)
    assert.strictEqual(payload.success, true)
    assert.strictEqual(payload.data.status, 'running')
    assert.ok(payload.data.name)
    assert.ok(payload.timestamp)
  })

  /**
   * 测试根路由返回正确的内容类型
   */
  it('should return correct content type', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/'
    })

    assert.ok(response.headers['content-type']?.includes('application/json'))
  })
})
