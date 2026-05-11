import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { loginRateLimits } from '../../db/repositories/index.js'

/**
 * 登录频率限制管理路由（管理员）
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取所有登录频率限制记录
   * @route GET /api/admin/rate-limits
   */
  fastify.get('/login-rate-limits', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'Rate Limit'],
      summary: '获取登录频率限制列表',
      description: '获取所有 IP 的登录频率限制记录（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, description: '页码' },
          pageSize: { type: 'integer', default: 20, description: '每页数量' }
        }
      },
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
                  ipAddress: { type: 'string' },
                  failedAttempts: { type: 'integer' },
                  lockedUntil: { type: 'string' },
                  lastAttemptAt: { type: 'string' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                pageSize: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as { page?: string; pageSize?: string }
      const page = Math.max(1, parseInt(query.page || '1', 10) || 1)
      const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize || '20', 10) || 20))

      const result = await loginRateLimits.getRateLimits(page, pageSize)

      return reply.send({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get rate limits error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取登录频率限制列表失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 解锁指定 IP
   * @route DELETE /api/admin/rate-limits/:ip
   */
  fastify.delete('/login-rate-limits/:ip', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'Rate Limit'],
      summary: '解锁 IP',
      description: '删除指定 IP 的登录频率限制记录，解除锁定（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          ip: { type: 'string', description: 'IP 地址' }
        },
        required: ['ip']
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
        404: {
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
      const params = request.params as { ip: string }
      const { ip } = params

      const deleted = await loginRateLimits.deleteByIpAddress(ip)

      if (!deleted) {
        return reply.status(404).send({
          success: false,
          error: '未找到该 IP 的记录',
          timestamp: new Date().toISOString()
        })
      }

      return reply.send({
        success: true,
        message: `IP ${ip} 已解锁`,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Delete rate limit error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '解锁 IP 失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 修改 IP 锁定时间
   * @route PUT /api/admin/rate-limits/:ip/lock
   */
  fastify.put('/login-rate-limits/:ip/lock', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'Rate Limit'],
      summary: '修改 IP 锁定时间',
      description: '修改指定 IP 的锁定到期时间（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          ip: { type: 'string', description: 'IP 地址' }
        },
        required: ['ip']
      },
      body: {
        type: 'object',
        properties: {
          lockedUntil: { type: 'string', description: '锁定到期时间（ISO 8601 格式），null 表示解除锁定' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                ipAddress: { type: 'string' },
                lockedUntil: { type: 'string' }
              }
            },
            timestamp: { type: 'string' }
          }
        },
        404: {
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
      const params = request.params as { ip: string }
      const { ip } = params
      const body = request.body as { lockedUntil?: string | null }
      const { lockedUntil } = body

      // 检查记录是否存在
      const existing = await loginRateLimits.getByIpAddress(ip)
      if (!existing) {
        return reply.status(404).send({
          success: false,
          error: '未找到该 IP 的记录',
          timestamp: new Date().toISOString()
        })
      }

      const updated = await loginRateLimits.updateLockedUntil(ip, lockedUntil || null)

      if (!updated) {
        return reply.status(500).send({
          success: false,
          error: '更新锁定时间失败',
          timestamp: new Date().toISOString()
        })
      }

      return reply.send({
        success: true,
        message: lockedUntil ? `IP ${ip} 已锁定至 ${lockedUntil}` : `IP ${ip} 已解除锁定`,
        data: {
          ipAddress: ip,
          lockedUntil: lockedUntil || null
        },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Update lock time error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '修改锁定时间失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 清理过期的登录频率限制记录
   * @route POST /api/admin/rate-limits/cleanup
   */
  fastify.post('/login-rate-limits/cleanup', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'Rate Limit'],
      summary: '清理过期记录',
      description: '清理所有已过期的登录频率限制记录（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                deletedCount: { type: 'integer' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const deletedCount = await loginRateLimits.cleanupExpiredRateLimits()

      return reply.send({
        success: true,
        message: `已清理 ${deletedCount} 条过期记录`,
        data: { deletedCount },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Cleanup rate limits error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '清理过期记录失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
