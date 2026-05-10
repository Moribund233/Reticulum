import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { getClient } from '../../db/index.js'
import type { BlogStats, ApiResponse } from '../../types/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 获取博客真实统计
   * @route GET /api/admin/stats
   */
  fastify.get('/stats', {
    schema: {
      tags: ['Admin'],
      summary: '获取博客统计',
      description: '从数据库获取博客的真实统计数据（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                totalPosts: { type: 'integer' },
                totalCategories: { type: 'integer' },
                totalTags: { type: 'integer' },
                totalViews: { type: 'integer' },
                totalComments: { type: 'integer' },
                pendingComments: { type: 'integer' },
                totalDrafts: { type: 'integer' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const db = getClient()

    const [postsResult, catsResult, tagsResult, viewsResult, commentsResult, pendingResult, draftsResult, seriesResult] =
      await Promise.all([
        db.execute("SELECT COUNT(*) as count FROM posts WHERE status = 'published'"),
        db.execute('SELECT COUNT(*) as count FROM categories'),
        db.execute('SELECT COUNT(*) as count FROM tags'),
        db.execute('SELECT COALESCE(SUM(view_count), 0) as total FROM posts'),
        db.execute('SELECT COUNT(*) as count FROM comments'),
        db.execute("SELECT COUNT(*) as count FROM comments WHERE is_approved = 0"),
        db.execute("SELECT COUNT(*) as count FROM posts WHERE status = 'draft'"),
        db.execute('SELECT COUNT(*) as count FROM series')
      ])

    const stats: BlogStats & {
      totalComments: number
      pendingComments: number
      totalDrafts: number
      totalSeries: number
    } = {
      totalPosts: Number(postsResult.rows[0]?.count || 0),
      totalCategories: Number(catsResult.rows[0]?.count || 0),
      totalTags: Number(tagsResult.rows[0]?.count || 0),
      totalViews: Number(viewsResult.rows[0]?.total || 0),
      totalComments: Number(commentsResult.rows[0]?.count || 0),
      pendingComments: Number(pendingResult.rows[0]?.count || 0),
      totalDrafts: Number(draftsResult.rows[0]?.count || 0),
      totalSeries: Number(seriesResult.rows[0]?.count || 0)
    }

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })
}
