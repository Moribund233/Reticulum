/**
 * 图片URL历史记录 API 路由
 * @module server/routes/admin/imageUrlHistory
 */
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import {
  getImageUrlHistory,
  createImageUrlHistory,
  deleteImageUrlHistory,
  clearImageUrlHistory,
  type CreateImageUrlHistoryInput
} from '../../db/repositories/imageUrlHistory.js'

/**
 * 注册图片URL历史记录路由
 * @param app - Fastify 实例
 */
export default async function (app: FastifyInstance): Promise<void> {
  /**
   * 获取所有图片URL历史记录
   * GET /api/admin/image-url-history
   */
  app.get('/', {
    schema: {
      tags: ['Admin'],
      summary: '获取图片URL历史记录',
      description: '获取所有外部图片URL使用历史（需要管理员权限）',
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
                  imageUrl: { type: 'string' },
                  proxyUrl: { type: 'string', nullable: true },
                  isProxy: { type: 'boolean' },
                  finalUrl: { type: 'string' },
                  createdAt: { type: 'string' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [app.requireAdmin]
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const history = await getImageUrlHistory()
      return reply.send({
        success: true,
        data: history,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      app.log.error('获取图片URL历史记录失败: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取图片URL历史记录失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 创建图片URL历史记录
   * POST /api/admin/image-url-history
   */
  app.post('/', {
    schema: {
      tags: ['Admin'],
      summary: '创建图片URL历史记录',
      description: '保存外部图片URL及防盗链配置（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['imageUrl', 'finalUrl'],
        properties: {
          imageUrl: { type: 'string', description: '原始图片URL' },
          proxyUrl: { type: 'string', nullable: true, description: '代理URL（可选）' },
          isProxy: { type: 'boolean', description: '是否使用代理' },
          finalUrl: { type: 'string', description: '最终使用的URL' }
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
                id: { type: 'string' },
                imageUrl: { type: 'string' },
                proxyUrl: { type: 'string', nullable: true },
                isProxy: { type: 'boolean' },
                finalUrl: { type: 'string' },
                createdAt: { type: 'string' }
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
        }
      }
    },
    preHandler: [app.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as CreateImageUrlHistoryInput

      // 验证必填字段
      if (!body.imageUrl || !body.finalUrl) {
        return reply.status(400).send({
          success: false,
          error: '缺少必填字段: imageUrl, finalUrl',
          timestamp: new Date().toISOString()
        })
      }

      const record = await createImageUrlHistory(body)
      return reply.send({
        success: true,
        data: record,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      app.log.error('创建图片URL历史记录失败: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '创建图片URL历史记录失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 删除单条图片URL历史记录
   * DELETE /api/admin/image-url-history/:id
   */
  app.delete('/:id', {
    schema: {
      tags: ['Admin'],
      summary: '删除图片URL历史记录',
      description: '删除指定的URL历史记录（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', description: '记录ID' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [app.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string }

      if (!id) {
        return reply.status(400).send({
          success: false,
          error: '缺少记录ID',
          timestamp: new Date().toISOString()
        })
      }

      await deleteImageUrlHistory(id)
      return reply.send({
        success: true,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      app.log.error('删除图片URL历史记录失败: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '删除图片URL历史记录失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 清空所有图片URL历史记录
   * DELETE /api/admin/image-url-history
   */
  app.delete('/', {
    schema: {
      tags: ['Admin'],
      summary: '清空图片URL历史记录',
      description: '清空所有URL历史记录（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [app.requireAdmin]
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      await clearImageUrlHistory()
      return reply.send({
        success: true,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      app.log.error('清空图片URL历史记录失败: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '清空图片URL历史记录失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
