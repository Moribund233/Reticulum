import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { comments as commentsRepo } from '../../db/repositories/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 获取所有评论（含待审核）
   * @route GET /api/admin/comments
   */
  fastify.get('/comments', {
    schema: {
      tags: ['Admin'],
      summary: '获取所有评论',
      description: '获取所有评论列表，支持分页和筛选状态（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 20, minimum: 1, maximum: 100 },
          approved: { type: 'string', enum: ['all', 'approved', 'pending'], default: 'all' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as { page?: number; pageSize?: number; approved?: string }
    const page = Math.max(1, query.page || 1)
    const pageSize = Math.min(100, Math.max(1, query.pageSize || 20))
    const filter = query.approved || 'all'

    let comments, total

    if (filter === 'pending') {
      const result = await commentsRepo.findPending(page, pageSize)
      comments = result.comments
      total = result.total
    } else {
      const result = await commentsRepo.findAll(page, pageSize, filter === 'approved')
      comments = result.comments
      total = result.total
    }

    return reply.send({
      success: true,
      data: comments,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 审核评论
   * @route PATCH /api/admin/comments/:id/approve
   */
  fastify.patch('/comments/:id/approve', {
    schema: {
      tags: ['Admin'],
      summary: '审核评论',
      description: '审核通过或拒绝评论（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        required: ['approved'],
        properties: {
          approved: { type: 'boolean' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const { approved } = request.body as { approved: boolean }

    const comment = await commentsRepo.approve(id, approved)

    if (!comment) {
      return reply.status(404).send({
        success: false,
        error: '评论不存在',
        timestamp: new Date().toISOString()
      })
    }

    return reply.send({
      success: true,
      message: approved ? '评论已通过审核' : '评论已拒绝',
      data: { id: comment.id, isApproved: comment.isApproved },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除评论
   * @route DELETE /api/admin/comments/:id
   */
  fastify.delete('/comments/:id', {
    schema: {
      tags: ['Admin'],
      summary: '删除评论',
      description: '删除指定评论（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }

    const comment = await commentsRepo.findById(id)
    if (!comment) {
      return reply.status(404).send({
        success: false,
        error: '评论不存在',
        timestamp: new Date().toISOString()
      })
    }

    await commentsRepo.remove(id)

    return reply.send({
      success: true,
      message: '评论已删除',
      timestamp: new Date().toISOString()
    })
  })
}
