import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { createWriteStream } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

// 上传配置
const UPLOAD_CONFIG = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  uploadDir: 'uploads',
  publicPath: '/uploads'
}

/**
 * 确保上传目录存在
 */
async function ensureUploadDir() {
  const uploadPath = path.join(process.cwd(), 'public', UPLOAD_CONFIG.uploadDir)
  await mkdir(uploadPath, { recursive: true })
  return uploadPath
}

/**
 * 生成唯一文件名
 */
function generateFileName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase()
  const uuid = randomUUID()
  return `${uuid}${ext}`
}

/**
 * 验证文件类型
 */
function validateFileType(mimetype: string): boolean {
  return UPLOAD_CONFIG.allowedMimeTypes.includes(mimetype)
}

/**
 * 上传路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  // 注册静态文件服务
  await fastify.register(import('@fastify/static'), {
    root: path.join(process.cwd(), 'public', UPLOAD_CONFIG.uploadDir),
    prefix: UPLOAD_CONFIG.publicPath,
    decorateReply: false
  })

  /**
   * 上传图片
   * @route POST /api/upload/image
   */
  fastify.post('/image', {
    schema: {
      tags: ['Upload'],
      summary: '上传图片',
      description: '上传图片文件，支持 JPG、PNG、GIF、WebP 格式，最大 5MB',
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
                size: { type: 'number', description: '文件大小（字节）' },
                mimetype: { type: 'string', description: '文件类型' }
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
    try {
      const data = await request.file({
        limits: {
          fileSize: UPLOAD_CONFIG.maxFileSize
        }
      })

      if (!data) {
        return reply.status(400).send({
          success: false,
          error: '未找到上传的文件',
          timestamp: new Date().toISOString()
        })
      }

      const { filename, mimetype, file } = data

      // 验证文件类型
      if (!validateFileType(mimetype)) {
        return reply.status(400).send({
          success: false,
          error: `不支持的文件类型: ${mimetype}。仅支持: ${UPLOAD_CONFIG.allowedMimeTypes.join(', ')}`,
          timestamp: new Date().toISOString()
        })
      }

      // 生成唯一文件名
      const newFilename = generateFileName(filename)
      const uploadDir = await ensureUploadDir()
      const filePath = path.join(uploadDir, newFilename)

      // 保存文件
      const writeStream = createWriteStream(filePath)
      await pipeline(file, writeStream)

      // 构建访问 URL
      const baseUrl = process.env.APP_URL || `${request.protocol}://${request.hostname}`
      const fileUrl = `${baseUrl}${UPLOAD_CONFIG.publicPath}/${newFilename}`

      // 获取文件大小
      const stats = await import('node:fs/promises').then(fs => fs.stat(filePath))

      return reply.send({
        success: true,
        data: {
          url: fileUrl,
          filename: newFilename,
          size: stats.size,
          mimetype
        },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Upload error: ' + String(error))

      // 检查是否是文件大小超限错误
      if ((error as Error).message?.includes('limit')) {
        return reply.status(413).send({
          success: false,
          error: `文件大小超过限制（最大 ${UPLOAD_CONFIG.maxFileSize / 1024 / 1024}MB）`,
          timestamp: new Date().toISOString()
        })
      }

      return reply.status(500).send({
        success: false,
        error: '上传失败，请稍后重试',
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
      description: '批量上传图片文件，最多 10 张，每张最大 5MB',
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
                  size: { type: 'number' },
                  mimetype: { type: 'string' }
                }
              }
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  filename: { type: 'string' },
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
    const files = request.files({
      limits: {
        fileSize: UPLOAD_CONFIG.maxFileSize
      }
    })

    const results: Array<{
      url: string
      filename: string
      size: number
      mimetype: string
    }> = []

    const errors: Array<{
      filename: string
      error: string
    }> = []

    const uploadDir = await ensureUploadDir()
    const baseUrl = process.env.APP_URL || `${request.protocol}://${request.hostname}`

    let count = 0
    const maxFiles = 10

    try {
      for await (const data of files) {
        if (count >= maxFiles) {
          errors.push({
            filename: data.filename,
            error: '超过最大文件数量限制（10 张）'
          })
          continue
        }

        try {
          const { filename, mimetype, file } = data

          // 验证文件类型
          if (!validateFileType(mimetype)) {
            errors.push({
              filename,
              error: `不支持的文件类型: ${mimetype}`
            })
            continue
          }

          // 生成唯一文件名
          const newFilename = generateFileName(filename)
          const filePath = path.join(uploadDir, newFilename)

          // 保存文件
          const writeStream = createWriteStream(filePath)
          await pipeline(file, writeStream)

          // 获取文件大小
          const stats = await import('node:fs/promises').then(fs => fs.stat(filePath))

          results.push({
            url: `${baseUrl}${UPLOAD_CONFIG.publicPath}/${newFilename}`,
            filename: newFilename,
            size: stats.size,
            mimetype
          })

          count++
        } catch (error) {
          errors.push({
            filename: data.filename,
            error: (error as Error).message || '上传失败'
          })
        }
      }

      return reply.send({
        success: true,
        data: results,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Batch upload error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '批量上传失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
