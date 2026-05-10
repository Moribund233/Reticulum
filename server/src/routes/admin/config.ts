import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { getUploadConfig, updateUploadConfig } from '../../services/configService.js'

interface UploadConfigBody {
  allowedTypes?: string[]
  maxFileSizeMB?: number
  defaultImageUrl?: string
  imageBaseUrl?: string
  enableLocalStorage?: boolean
}

/**
 * 配置管理路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取上传配置
   * @route GET /api/admin/config/upload
   */
  fastify.get('/config/upload', {
    schema: {
      tags: ['Admin'],
      summary: '获取上传配置',
      description: '获取当前上传配置（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                allowedTypes: { type: 'array', items: { type: 'string' } },
                maxFileSizeMB: { type: 'number' },
                defaultImageUrl: { type: 'string' },
                imageBaseUrl: { type: 'string' },
                enableLocalStorage: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const config = await getUploadConfig()
      return reply.send({
        success: true,
        data: config,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get upload config error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取配置失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 更新上传配置
   * @route PUT /api/admin/config/upload
   */
  fastify.put('/config/upload', {
    schema: {
      tags: ['Admin'],
      summary: '更新上传配置',
      description: '更新上传配置（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        properties: {
          allowedTypes: {
            type: 'array',
            items: { type: 'string', enum: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff'] }
          },
          maxFileSizeMB: { type: 'number', minimum: 1, maximum: 100 },
          defaultImageUrl: { type: 'string', format: 'uri' },
          imageBaseUrl: { type: 'string' },
          enableLocalStorage: { type: 'boolean' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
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
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const config = request.body as UploadConfigBody

      // 验证 allowedTypes
      if (config.allowedTypes !== undefined) {
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp', 'image/tiff']
        const invalidTypes = config.allowedTypes.filter((type: string) => !validTypes.includes(type))
        if (invalidTypes.length > 0) {
          return reply.status(400).send({
            success: false,
            error: `不支持的文件类型: ${invalidTypes.join(', ')}`,
            timestamp: new Date().toISOString()
          })
        }
      }

      // 验证 maxFileSizeMB
      if (config.maxFileSizeMB !== undefined) {
        if (config.maxFileSizeMB < 1 || config.maxFileSizeMB > 100) {
          return reply.status(400).send({
            success: false,
            error: '文件大小限制必须在 1-100 MB 之间',
            timestamp: new Date().toISOString()
          })
        }
      }

      // 验证 URL 格式
      if (config.defaultImageUrl !== undefined) {
        try {
          const url = new URL(config.defaultImageUrl)
          if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            throw new Error('Invalid protocol')
          }
        } catch {
          return reply.status(400).send({
            success: false,
            error: '默认图片 URL 格式无效',
            timestamp: new Date().toISOString()
          })
        }
      }

      await updateUploadConfig(config)

      return reply.send({
        success: true,
        message: '配置已更新',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Update upload config error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '更新配置失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
