/**
 * 分类路由测试
 * @module test/routes/categories
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'

describe('Categories Routes', () => {
  let app: FastifyInstance

  before(async () => {
    app = await build()
  })

  after(async () => {
    await app.close()
  })

  /**
   * 测试获取分类列表
   */
  describe('GET /api/categories', () => {
    it('should return categories list', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/categories'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(Array.isArray(payload.data))
    })

    it('should return categories with required fields', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/categories'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      if (payload.data.length > 0) {
        const category = payload.data[0]
        assert.ok(category.id)
        assert.ok(category.name)
        assert.ok(category.slug)
        assert.ok(typeof category.postCount === 'number')
      }
    })
  })

  /**
   * 测试获取单个分类
   */
  describe('GET /api/categories/:slug', () => {
    it('should return category details for valid slug', async () => {
      // 首先获取分类列表
      const listResponse = await app.inject({
        method: 'GET',
        url: '/api/categories'
      })

      const listPayload = JSON.parse(listResponse.payload)
      if (listPayload.data.length === 0) {
        console.log('Skipping test: no categories available')
        return
      }

      const slug = listPayload.data[0].slug

      const response = await app.inject({
        method: 'GET',
        url: `/api/categories/${slug}`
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
        url: '/api/categories/non-existent-slug-12345'
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })
  })
})
