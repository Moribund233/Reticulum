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
