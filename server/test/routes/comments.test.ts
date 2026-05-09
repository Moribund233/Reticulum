/**
 * 评论路由测试
 * @module test/routes/comments
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'

describe('Comments Routes', () => {
  let app: FastifyInstance
  let testPostId: string | null = null

  before(async () => {
    app = await build()

    // 获取一篇文章用于测试
    const postsResponse = await app.inject({
      method: 'GET',
      url: '/api/posts?pageSize=1'
    })

    const postsPayload = JSON.parse(postsResponse.payload)
    if (postsPayload.data.length > 0) {
      // 获取文章详情以获取 ID
      const postResponse = await app.inject({
        method: 'GET',
        url: `/api/posts/${postsPayload.data[0].slug}`
      })
      const postPayload = JSON.parse(postResponse.payload)
      testPostId = postPayload.data.id
    }
  })

  after(async () => {
    await app.close()
  })

  /**
   * 测试获取文章评论
   */
  describe('GET /api/comments/:postId', () => {
    it('should return comments for valid post', async function() {
      if (!testPostId) {
        console.log('Skipping test: no posts available')
        return
      }

      const response = await app.inject({
        method: 'GET',
        url: `/api/comments/${testPostId}`
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(Array.isArray(payload.data))
      assert.ok(typeof payload.count === 'number')
    })

    it('should return 404 for non-existent post', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/comments/non-existent-post-id-12345'
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })
  })

  /**
   * 测试创建评论
   */
  describe('POST /api/comments', () => {
    it('should create a comment', async function() {
      if (!testPostId) {
        console.log('Skipping test: no posts available')
        return
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/comments',
        payload: {
          postId: testPostId,
          authorName: 'Test User',
          authorEmail: 'test@example.com',
          content: 'This is a test comment'
        }
      })

      assert.strictEqual(response.statusCode, 201)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(payload.message)
      assert.ok(payload.data.id)
      assert.strictEqual(payload.data.authorName, 'Test User')
    })

    it('should return 404 for non-existent post', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/comments',
        payload: {
          postId: 'non-existent-post-id-12345',
          authorName: 'Test User',
          authorEmail: 'test@example.com',
          content: 'This is a test comment'
        }
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })

    it('should return 400 for invalid email', async function() {
      if (!testPostId) {
        console.log('Skipping test: no posts available')
        return
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/comments',
        payload: {
          postId: testPostId,
          authorName: 'Test User',
          authorEmail: 'invalid-email',
          content: 'This is a test comment'
        }
      })

      assert.strictEqual(response.statusCode, 400)
    })

    it('should return 400 for empty content', async function() {
      if (!testPostId) {
        console.log('Skipping test: no posts available')
        return
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/comments',
        payload: {
          postId: testPostId,
          authorName: 'Test User',
          authorEmail: 'test@example.com',
          content: ''
        }
      })

      assert.strictEqual(response.statusCode, 400)
    })
  })

  /**
   * 测试删除评论
   */
  describe('DELETE /api/comments/:id', () => {
    it('should return 404 for non-existent comment', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/comments/non-existent-comment-id-12345'
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })
  })

  /**
   * 测试审核评论
   */
  describe('PATCH /api/comments/:id/approve', () => {
    it('should return 404 for non-existent comment', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: '/api/comments/non-existent-comment-id-12345/approve',
        payload: {
          approved: true
        }
      })

      assert.strictEqual(response.statusCode, 404)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, false)
    })
  })

  /**
   * 测试获取待审核评论列表
   */
  describe('GET /api/comments/pending/list', () => {
    it('should return pending comments list', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/comments/pending/list'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.ok(Array.isArray(payload.data))
      assert.ok(payload.pagination)
    })

    it('should support pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/comments/pending/list?page=1&pageSize=10'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = JSON.parse(response.payload)
      assert.strictEqual(payload.success, true)
      assert.strictEqual(payload.pagination.page, 1)
      assert.strictEqual(payload.pagination.pageSize, 10)
    })
  })
})
