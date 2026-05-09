/**
 * 标签路由测试
 * @module test/routes/tags
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'

describe('Tags Routes', () => {
  let app: FastifyInstance

  before(async () => {
    app = await build()
  })

  after(async () => {
    await app.close()
  })

  /**
   * 测试获取标签列表
   */
  describe('GET /api/tags', () => {
    it('should return tags list', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/tags'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(Array.isArray(payload.data))
    })

    it('should return tags with required fields', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/tags'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      if (payload.data.length > 0) {
        const tag = payload.data[0]
        assert.ok(tag.id)
        assert.ok(tag.name)
        assert.ok(tag.slug)
        assert.ok(typeof tag.postCount === 'number')
      }
    })
  })

  /**
   * 测试获取单个标签
   */
  describe('GET /api/tags/:slug', () => {
    it('should return tag details for valid slug', async () => {
      // 首先获取标签列表
      const listResponse = await app.inject({
        method: 'GET',
        url: '/api/tags'
      })

      const listPayload = JSON.parse(listResponse.payload)
      if (listPayload.data.length === 0) {
        console.log('Skipping test: no tags available')
        return
      }

      const slug = listPayload.data[0].slug

      const response = await app.inject({
        method: 'GET',
        url: `/api/tags/${slug}`
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(payload.data.id)
      assert.ok(payload.data.name)
      assert.ok(payload.data.slug)
    })

    it('should return 404 for non-existent slug', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/tags/non-existent-slug-12345'
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })
  })
})
