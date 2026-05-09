/**
 * RSS 路由测试
 * @module test/routes/rss
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'

describe('RSS Routes', () => {
  let app: FastifyInstance

  before(async () => {
    app = await build()
  })

  after(async () => {
    await app.close()
  })

  /**
   * 测试获取 RSS 订阅
   */
  describe('GET /rss.xml', () => {
    it('should return RSS feed', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/rss'
      })

      assert.strictEqual(response.statusCode, 200)
      assert.ok(response.headers['content-type']?.includes('application/xml'))
    })

    it('should return valid RSS XML structure', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/rss'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = response.payload
      assert.ok(payload.includes('<?xml version="1.0"'))
      assert.ok(payload.includes('<rss'))
      assert.ok(payload.includes('<channel>'))
      assert.ok(payload.includes('<title>'))
      assert.ok(payload.includes('</rss>'))
    })

    it('should include items if posts exist', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/rss'
      })

      assert.strictEqual(response.statusCode, 200)

      const payload = response.payload
      // 如果有文章，应该包含 item 标签
      if (payload.includes('<item>')) {
        assert.ok(payload.includes('<title>'))
        assert.ok(payload.includes('<link>'))
        assert.ok(payload.includes('<pubDate>'))
      }
    })
  })
})
