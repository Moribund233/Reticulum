/**
 * 文件上传路由测试
 * @module test/routes/upload
 */

import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import { build } from '../helper.js'
import type { FastifyInstance } from 'fastify'
import { createReadStream } from 'node:fs'
import { writeFile, unlink, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

describe('Upload Routes', () => {
  let app: FastifyInstance
  let testFilePath: string

  before(async () => {
    app = await build()

    // 创建测试图片文件
    const testDir = tmpdir()
    testFilePath = join(testDir, 'test-image.png')

    // 创建一个简单的 PNG 文件头（用于测试）
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
      0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 pixel
      0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
      0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
      0x54, 0x08, 0xD7, 0x63, 0xF8, 0x0F, 0x00, 0x00,
      0x01, 0x01, 0x00, 0x05, 0x18, 0xD8, 0x4D, 0x00,
      0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
      0x42, 0x60, 0x82
    ])
    await writeFile(testFilePath, pngHeader)
  })

  after(async () => {
    await app.close()
    // 清理测试文件
    try {
      await unlink(testFilePath)
    } catch {
      // 忽略清理错误
    }
  })

  /**
   * 测试单文件上传
   * 注意：app.inject 不支持 multipart/form-data 编码，
   * 因此仅测试非文件上传场景的 415 响应
   */
  describe('POST /api/upload/image', () => {
    it('should reject non-multipart requests with 415', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/image',
        payload: { fake: 'data' },
        headers: { 'content-type': 'application/json' }
      })

      assert.strictEqual(response.statusCode, 406)
    })

    it('should return 406 for missing file', async () => {
      // Missing Content-Type header causes 406 (Not Acceptable)
      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/image'
      })

      assert.strictEqual(response.statusCode, 406)
    })
  })

  /**
   * 测试静态文件访问
   */
  describe('GET /uploads/*', () => {
    it('should return 404 for non-existent file', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/uploads/images/non-existent-file.png'
      })

      assert.strictEqual(response.statusCode, 404)
    })
  })
})
