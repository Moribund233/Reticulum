import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { getBackgroundConfig, getBackgroundImageOptions } from '../../services/configService.js'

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
}
