import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import {
  getUploadConfig,
  updateUploadConfig,
  getBackgroundConfig,
  setBackgroundConfig,
  getBackgroundImageOptions,
  setBackgroundImageOptions
} from '../../services/configService.js'
import type { BackgroundImageOption } from '../../services/configService.js'

// URL 是 Node.js 全局对象，但 ESLint 可能无法识别
declare const URL: typeof globalThis.URL

interface UploadConfigBody {
  allowedTypes?: string[]
  maxFileSizeMB?: number
  defaultImageUrl?: string
  imageBaseUrl?: string
  enableLocalStorage?: boolean
}

interface BackgroundConfigBody {
  url?: string
  enabled?: boolean
}

interface BackgroundOptionsBody {
  options: BackgroundImageOption[]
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

  /**
   * 获取背景配置
   * @route GET /api/admin/config/background
   */
  fastify.get('/config/background', {
    schema: {
      tags: ['Admin'],
      summary: '获取背景配置',
      description: '获取当前背景图片配置（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                url: { type: 'string' },
                enabled: { type: 'boolean' }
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
      const config = await getBackgroundConfig()
      return reply.send({
        success: true,
        data: config,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get background config error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取背景配置失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 更新背景配置
   * @route PUT /api/admin/config/background
   */
  fastify.put('/config/background', {
    schema: {
      tags: ['Admin'],
      summary: '更新背景配置',
      description: '更新背景图片配置（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        properties: {
          url: { type: 'string', description: '背景图片URL' },
          enabled: { type: 'boolean', description: '是否启用背景图片' }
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
      const { url, enabled } = request.body as BackgroundConfigBody

      // 如果启用背景但未提供URL，返回错误
      if (enabled === true && (!url || url.trim() === '')) {
        return reply.status(400).send({
          success: false,
          error: '启用背景图片时必须提供有效的图片URL',
          timestamp: new Date().toISOString()
        })
      }

      // 验证URL格式（如果提供了URL）
      if (url && url.trim() !== '') {
        try {
          const urlObj = new URL(url)
          if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
            throw new Error('Invalid protocol')
          }
        } catch {
          return reply.status(400).send({
            success: false,
            error: '背景图片URL格式无效',
            timestamp: new Date().toISOString()
          })
        }
      }

      await setBackgroundConfig(url || '', enabled ?? false)

      return reply.send({
        success: true,
        message: '背景配置已更新',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Update background config error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '更新背景配置失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 获取背景图片选项列表
   * @route GET /api/admin/config/background-options
   */
  fastify.get('/config/background-options', {
    schema: {
      tags: ['Admin'],
      summary: '获取背景图片选项',
      description: '获取管理员配置的可选背景图片列表（需要管理员权限）',
      security: [{ bearerAuth: [] }],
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
                  id: { type: 'string' },
                  url: { type: 'string' },
                  name: { type: 'string' },
                  thumbnail: { type: 'string' }
                }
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
      const options = await getBackgroundImageOptions()
      return reply.send({
        success: true,
        data: options,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get background options error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取背景图片选项失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 更新背景图片选项列表
   * @route PUT /api/admin/config/background-options
   */
  fastify.put('/config/background-options', {
    schema: {
      tags: ['Admin'],
      summary: '更新背景图片选项',
      description: '更新可选背景图片列表（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['options'],
        properties: {
          options: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'url', 'name'],
              properties: {
                id: { type: 'string', description: '图片唯一标识' },
                url: { type: 'string', format: 'uri', description: '图片URL' },
                name: { type: 'string', description: '图片名称' },
                thumbnail: { type: 'string', format: 'uri', description: '缩略图URL（可选）' }
              }
            }
          }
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
      const { options } = request.body as BackgroundOptionsBody

      // 验证每个选项的URL格式
      for (const option of options) {
        try {
          const urlObj = new URL(option.url)
          if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
            throw new Error('Invalid protocol')
          }
        } catch {
          return reply.status(400).send({
            success: false,
            error: `图片 "${option.name}" 的URL格式无效`,
            timestamp: new Date().toISOString()
          })
        }
      }

      await setBackgroundImageOptions(options)

      return reply.send({
        success: true,
        message: '背景图片选项已更新',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Update background options error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '更新背景图片选项失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
