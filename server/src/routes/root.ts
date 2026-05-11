import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { getClient } from '../db/index.js'
import { ApiResponse, BlogStats } from '../types/index.js'

/**
 * 根路由和基础 API 路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {

  /**
   * 健康检查端点
   * @route GET /
   */
  fastify.get('/', async (_request: FastifyRequest, reply: FastifyReply) => {
    const response: ApiResponse<{ name: string; version: string; status: string }> = {
      success: true,
      data: {
        name: 'Reticulum Blog API',
        version: '1.0.0',
        status: 'running'
      },
      timestamp: new Date().toISOString()
    }
    return reply.send(response)
  })

  /**
   * 健康检查
   * @route GET /health
   */
  fastify.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.send({
      success: true,
      data: {
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 记录页面访问
   * @route POST /api/analytics/track
   */
  fastify.post('/analytics/track', {
    schema: {
      tags: ['Analytics'],
      summary: '记录页面访问',
      description: '记录页面访问数据',
      body: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '页面路径' }
        },
        required: ['path']
      }
    }
  }, async (request: FastifyRequest<{ Body: { path: string } }>, reply: FastifyReply) => {
    const { path } = request.body
    const today = new Date().toISOString().split('T')[0]
    const db = getClient()

    await db.execute({
      sql: `INSERT INTO page_views (path, date, count) VALUES (?, ?, 1)
        ON CONFLICT(path, date) DO UPDATE SET count = count + 1`,
      args: [path, today]
    })

    return reply.send({ success: true, timestamp: new Date().toISOString() })
  })

  /**
   * 获取访问统计（管理员）
   * @route GET /api/analytics/views
   */
  fastify.get('/analytics/views', {
    schema: {
      tags: ['Analytics'],
      summary: '获取访问统计',
      description: '获取页面访问统计数据（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          days: { type: 'integer', default: 30, description: '统计天数' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as { days?: string }
    const days = Math.min(365, Math.max(1, parseInt(query.days || '30', 10) || 30))
    const db = getClient()

    const result = await db.execute({
      sql: `SELECT date, SUM(count) as count FROM page_views
        WHERE date >= date('now', ?)
        GROUP BY date ORDER BY date ASC`,
      args: [`-${days} days`]
    })

    const totalResult = await db.execute('SELECT COALESCE(SUM(count), 0) as total FROM page_views')
    const total = Number(totalResult.rows[0]?.total || 0)

    const dailyViews = result.rows.map(row => ({
      date: String(row.date),
      count: Number(row.count)
    }))

    return reply.send({
      success: true,
      data: { total, dailyViews },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取博客统计信息
   * @route GET /api/stats
   */
  fastify.get('/stats', {
    schema: {
      tags: ['Health'],
      summary: '获取博客统计信息',
      description: '返回博客的基本统计数据',
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                totalPosts: { type: 'number' },
                totalCategories: { type: 'number' },
                totalTags: { type: 'number' },
                totalViews: { type: 'number' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const db = getClient()

    const [postsResult, catsResult, tagsResult, viewsResult] = await Promise.all([
      db.execute("SELECT COUNT(*) as count FROM posts WHERE status = 'published'"),
      db.execute('SELECT COUNT(*) as count FROM categories'),
      db.execute('SELECT COUNT(*) as count FROM tags'),
      db.execute('SELECT COALESCE(SUM(view_count), 0) as total FROM posts')
    ])

    const stats: BlogStats = {
      totalPosts: Number(postsResult.rows[0]?.count || 0),
      totalCategories: Number(catsResult.rows[0]?.count || 0),
      totalTags: Number(tagsResult.rows[0]?.count || 0),
      totalViews: Number(viewsResult.rows[0]?.total || 0)
    }

    return reply.send({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    })
  })
}
