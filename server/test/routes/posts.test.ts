/**
 * 文章路由测试
 * @module test/routes/posts
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'

describe('Posts Routes', () => {
  let app: FastifyInstance

  before(async () => {
    app = await build()
  })

  after(async () => {
    await app.close()
  })

  /**
   * 测试获取文章列表
   */
  describe('GET /api/posts', () => {
    it('should return paginated posts list', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(Array.isArray(payload.data))
      assert.ok(payload.pagination)
      assert.ok(typeof payload.pagination.page === 'number')
      assert.ok(typeof payload.pagination.total === 'number')
      assert.ok(typeof payload.pagination.totalPages === 'number')
    })

    it('should support pagination parameters', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts?page=1&pageSize=5'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(payload.data.length <= 5)
      assert.strictEqual(payload.pagination.page, 1)
      assert.strictEqual(payload.pagination.pageSize, 5)
    })

    it('should filter by category', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts?category=technology'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
    })

    it('should filter by tag', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts?tag=vue'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
    })
  })

  /**
   * 测试获取推荐文章
   */
  describe('GET /api/posts/featured', () => {
    it('should return featured posts', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts/featured'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(Array.isArray(payload.data))
    })

    it('should respect limit parameter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts/featured?limit=3'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(payload.data.length <= 3)
    })
  })

  /**
   * 测试获取文章详情
   */
  describe('GET /api/posts/:slug', () => {
    it('should return post details for valid slug', async () => {
      // 首先获取一篇文章列表
      const listResponse = await app.inject({
        method: 'GET',
        url: '/api/posts?pageSize=1'
      })

      const listPayload = JSON.parse(listResponse.payload)
      if (listPayload.data.length === 0) {
        console.log('Skipping test: no posts available')
        return
      }

      const slug = listPayload.data[0].slug

      const response = await app.inject({
        method: 'GET',
        url: `/api/posts/${slug}`
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(payload.data.id)
      assert.ok(payload.data.title)
      assert.ok(payload.data.content)
      assert.ok(payload.data.author)
    })

    it('should return 404 for non-existent slug', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/posts/non-existent-slug-12345'
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
      assert.ok(payload.error)
    })
  })

  /**
   * 测试点赞文章
   */
  describe('POST /api/posts/:slug/like', () => {
    it('should like a post', async () => {
      const slug = 'test-post'

      const response = await app.inject({
        method: 'POST',
        url: `/api/posts/${slug}/like`
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(payload.message)
    })

    it('should return 404 for non-existent slug', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/posts/non-existent-slug-12345/like'
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })
  })
})
