import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { createWriteStream, mkdirSync, existsSync } from 'node:fs'
import { join, extname } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { randomUUID } from 'node:crypto'


/**
 * 上传目录配置
 */
const UPLOAD_DIR = join(process.cwd(), 'uploads', 'images')
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

/**
 * 确保上传目录存在
 */
function ensureUploadDir(): void {
  if (!existsSync(UPLOAD_DIR)) {
    mkdirSync(UPLOAD_DIR, { recursive: true })
  }
}

/**
 * 生成唯一文件名
 * @param originalName 原始文件名
 * @returns 生成的文件名
 */
function generateFileName(originalName: string): string {
  const ext = extname(originalName).toLowerCase()
  return `${randomUUID()}${ext}`
}

/**
 * 验证文件类型
 * @param mimeType 文件 MIME 类型
 * @returns 是否允许
 */
function isValidMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.includes(mimeType)
}

/**
 * 上传相关路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  // 确保上传目录存在
  ensureUploadDir()

  /**
   * 上传图片
   * @route POST /api/upload/image
   */
  fastify.post('/image', {
    schema: {
      tags: ['Upload'],
      summary: '上传图片',
      description: '上传图片文件，支持 JPEG、PNG、GIF、WebP 格式，最大 5MB',
      consumes: ['multipart/form-data'],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                url: { type: 'string', description: '图片访问 URL' },
                filename: { type: 'string', description: '文件名' },
                originalName: { type: 'string', description: '原始文件名' },
                size: { type: 'integer', description: '文件大小（字节）' },
                mimeType: { type: 'string', description: 'MIME 类型' }
              }
            },
            timestamp: { type: 'string' }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        },
        413: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const data = await request.file()

    if (!data) {
      return reply.status(400).send({
        success: false,
        error: '未找到上传的文件',
        timestamp: new Date().toISOString()
      })
    }

    // 验证文件类型
    if (!isValidMimeType(data.mimetype)) {
      return reply.status(400).send({
        success: false,
        error: `不支持的文件类型: ${data.mimetype}。仅支持: ${ALLOWED_MIME_TYPES.join(', ')}`,
        timestamp: new Date().toISOString()
      })
    }

    // 验证文件大小
    if (data.file.truncated) {
      return reply.status(413).send({
        success: false,
        error: `文件大小超过限制（最大 ${MAX_FILE_SIZE / 1024 / 1024}MB）`,
        timestamp: new Date().toISOString()
      })
    }

    const filename = generateFileName(data.filename)
    const filepath = join(UPLOAD_DIR, filename)
    const fileUrl = `/uploads/images/${filename}`

    try {
      // 保存文件
      await pipeline(data.file, createWriteStream(filepath))

      // 获取文件大小
      const stats = await import('node:fs/promises').then(fs => fs.stat(filepath))

      return reply.send({
        success: true,
        data: {
          url: fileUrl,
          filename,
          originalName: data.filename,
          size: stats.size,
          mimeType: data.mimetype
        },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error(`文件上传失败: ${error}`)
      return reply.status(500).send({
        success: false,
        error: '文件上传失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 批量上传图片
   * @route POST /api/upload/images
   */
  fastify.post('/images', {
    schema: {
      tags: ['Upload'],
      summary: '批量上传图片',
      description: '批量上传图片文件，最多支持 10 张',
      consumes: ['multipart/form-data'],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  url: { type: 'string' },
                  filename: { type: 'string' },
                  originalName: { type: 'string' },
                  size: { type: 'integer' },
                  mimeType: { type: 'string' }
                }
              }
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  originalName: { type: 'string' },
                  error: { type: 'string' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const files = request.files()
    const results: Array<{
      url: string
      filename: string
      originalName: string
      size: number
      mimeType: string
    }> = []
    const errors: Array<{ originalName: string; error: string }> = []

    let count = 0
    const MAX_FILES = 10

    for await (const data of files) {
      if (count >= MAX_FILES) {
        errors.push({
          originalName: data.filename,
          error: '超过最大上传数量限制（10 张）'
        })
        continue
      }

      // 验证文件类型
      if (!isValidMimeType(data.mimetype)) {
        errors.push({
          originalName: data.filename,
          error: `不支持的文件类型: ${data.mimetype}`
        })
        continue
      }

      // 验证文件大小
      if (data.file.truncated) {
        errors.push({
          originalName: data.filename,
          error: '文件大小超过限制'
        })
        continue
      }

      const filename = generateFileName(data.filename)
      const filepath = join(UPLOAD_DIR, filename)
      const fileUrl = `/uploads/images/${filename}`

      try {
        await pipeline(data.file, createWriteStream(filepath))
        const stats = await import('node:fs/promises').then(fs => fs.stat(filepath))

        results.push({
          url: fileUrl,
          filename,
          originalName: data.filename,
          size: stats.size,
          mimeType: data.mimetype
        })
        count++
      } catch (error) {
        fastify.log.error(`文件上传失败: ${error}`)
        errors.push({
          originalName: data.filename,
          error: '文件保存失败'
        })
      }
    }

    return reply.send({
      success: true,
      data: results,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString()
    })
  })
}
