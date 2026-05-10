import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { getBackgroundConfig, getBackgroundImageOptions, getBingImageUrl } from '../../services/configService.js'

/**
 * 公共配置路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取背景配置（公共接口，无需认证）
   * @route GET /api/config/background
   */
  fastify.get('/background', {
    schema: {
      tags: ['Config'],
      summary: '获取背景配置',
      description: '获取当前背景图片配置（公开接口）',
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
    }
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
   * 获取背景图片选项列表（公共接口，无需认证）
   * @route GET /api/config/background-options
   */
  fastify.get('/background-options', {
    schema: {
      tags: ['Config'],
      summary: '获取背景图片选项',
      description: '获取管理员配置的可选背景图片列表（公开接口）',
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
    }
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
   * 获取 Bing 每日图片的真实 URL（公共接口，无需认证）
   * @route GET /api/config/bing-image
   */
  fastify.get('/bing-image', {
    schema: {
      tags: ['Config'],
      summary: '获取 Bing 每日图片',
      description: '从 uapis 获取 Bing 每日图片的真实 URL（公开接口）',
      querystring: {
        type: 'object',
        properties: {
          random: { type: 'string', enum: ['true', 'false'], default: 'true' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                url: { type: 'string' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{ Querystring: { random?: string } }>, reply: FastifyReply) => {
    try {
      const random = request.query.random !== 'false'
      const imageUrl = await getBingImageUrl(random)
      return reply.send({
        success: true,
        data: { url: imageUrl },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get bing image error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取 Bing 图片失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
