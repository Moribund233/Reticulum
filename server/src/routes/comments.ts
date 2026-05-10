import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { comments as commentsRepo } from '../db/repositories/index.js'
import type { ApiResponse, PaginatedResponse, Comment } from '../types/index.js'

/**
 * 评论路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取文章评论列表
   * @route GET /api/comments
   */
  fastify.get('/', {
    schema: {
      tags: ['Comments'],
      summary: '获取文章评论',
      description: '获取指定文章的所有已审核评论',
      querystring: {
        type: 'object',
        properties: {
          postId: { type: 'string', description: '文章 ID' }
        },
        required: ['postId']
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
                  id: { type: 'string' },
                  postId: { type: 'string' },
                  parentId: { type: 'string' },
                  authorName: { type: 'string' },
                  authorEmail: { type: 'string' },
                  authorWebsite: { type: 'string' },
                  content: { type: 'string' },
                  isApproved: { type: 'boolean' },
                  createdAt: { type: 'string' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { postId: string }
  }>, reply: FastifyReply) => {
    const { postId } = request.query

    const comments = await commentsRepo.findByPostId(postId, {
      onlyApproved: true,
      includeReplies: true
    })

    // 构建评论树
    const commentTree = buildCommentTree(comments)

    const response: ApiResponse<typeof commentTree> = {
      success: true,
      data: commentTree,
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })

  /**
   * 发表评论
   * @route POST /api/comments
   */
  fastify.post('/', {
    schema: {
      tags: ['Comments'],
      summary: '发表评论',
      description: '为指定文章发表评论，需要管理员审核后显示',
      body: {
        type: 'object',
        properties: {
          postId: { type: 'string', description: '文章 ID' },
          parentId: { type: 'string', description: '回复的评论 ID（可选）' },
          authorName: { type: 'string', description: '评论者名称' },
          authorEmail: { type: 'string', description: '评论者邮箱' },
          authorWebsite: { type: 'string', description: '评论者网站（可选）' },
          content: { type: 'string', description: '评论内容' }
        },
        required: ['postId', 'authorName', 'authorEmail', 'content']
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                authorName: { type: 'string' },
                content: { type: 'string' },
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
    }
  }, async (request: FastifyRequest<{
    Body: {
      postId: string
      parentId?: string
      authorName: string
      authorEmail: string
      authorWebsite?: string
      content: string
    }
  }>, reply: FastifyReply) => {
    const { postId, parentId, authorName, authorEmail, authorWebsite, content } = request.body

    // 验证输入
    if (!postId || !authorName || !authorEmail || !content) {
      return reply.status(400).send({
        success: false,
        error: '请填写所有必填字段',
        timestamp: new Date().toISOString()
      })
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(authorEmail)) {
      return reply.status(400).send({
        success: false,
        error: '请输入有效的邮箱地址',
        timestamp: new Date().toISOString()
      })
    }

    // 验证内容长度
    if (content.length < 2 || content.length > 2000) {
      return reply.status(400).send({
        success: false,
        error: '评论内容长度应在 2-2000 字符之间',
        timestamp: new Date().toISOString()
      })
    }

    try {
      const comment = await commentsRepo.create({
        postId,
        parentId,
        authorName: authorName.trim(),
        authorEmail: authorEmail.trim(),
        authorWebsite: authorWebsite?.trim(),
        content: content.trim(),
        isApproved: false // 默认需要审核
      })

      return reply.status(201).send({
        success: true,
        message: '评论发表成功，等待审核后显示',
        data: {
          id: comment.id,
          authorName: comment.authorName,
          content: comment.content,
          createdAt: comment.createdAt
        },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Create comment error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '发表评论失败，请稍后重试',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 获取所有评论（管理后台）
   * @route GET /api/admin/comments
   */
  fastify.get('/admin/comments', {
    schema: {
      tags: ['Admin', 'Comments'],
      summary: '获取所有评论',
      description: '管理后台获取评论列表，需要管理员权限',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 20, minimum: 1, maximum: 100 },
          status: { type: 'string', enum: ['all', 'pending', 'approved'], default: 'all' }
        }
      },
      security: [{ bearerAuth: [] }]
    }
  }, async (request: FastifyRequest<{
    Querystring: {
      page?: number
      pageSize?: number
      status?: 'all' | 'pending' | 'approved'
    }
  }>, reply: FastifyReply) => {
    // 检查权限
    await request.jwtVerify()
    const user = request.user as { role: string }

    if (user.role !== 'admin') {
      return reply.status(403).send({
        success: false,
        error: '需要管理员权限',
        timestamp: new Date().toISOString()
      })
    }

    const page = Math.max(1, request.query.page || 1)
    const pageSize = Math.min(100, Math.max(1, request.query.pageSize || 20))
    const { status = 'all' } = request.query

    let result
    if (status === 'pending') {
      result = await commentsRepo.findPending(page, pageSize)
    } else {
      result = await commentsRepo.findAll(page, pageSize)
    }

    const totalPages = Math.ceil(result.total / pageSize)

    const response: PaginatedResponse<Comment> = {
      success: true,
      data: result.comments,
      pagination: {
        page,
        pageSize,
        total: result.total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })

  /**
   * 审核评论
   * @route PATCH /api/admin/comments/:id/approve
   */
  fastify.patch('/admin/comments/:id/approve', {
    schema: {
      tags: ['Admin', 'Comments'],
      summary: '审核评论',
      description: '通过或拒绝评论，需要管理员权限',
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          isApproved: { type: 'boolean', description: '是否通过审核' }
        },
        required: ['isApproved']
      },
      security: [{ bearerAuth: [] }]
    }
  }, async (request: FastifyRequest<{
    Params: { id: string }
    Body: { isApproved: boolean }
  }>, reply: FastifyReply) => {
    // 检查权限
    await request.jwtVerify()
    const user = request.user as { role: string }

    if (user.role !== 'admin') {
      return reply.status(403).send({
        success: false,
        error: '需要管理员权限',
        timestamp: new Date().toISOString()
      })
    }

    const { id } = request.params
    const { isApproved } = request.body

    const comment = await commentsRepo.approve(id, isApproved)

    if (!comment) {
      return reply.status(404).send({
        success: false,
        error: '评论不存在',
        timestamp: new Date().toISOString()
      })
    }

    return reply.send({
      success: true,
      message: isApproved ? '评论已通过审核' : '评论已拒绝',
      data: comment,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除评论
   * @route DELETE /api/admin/comments/:id
   */
  fastify.delete('/admin/comments/:id', {
    schema: {
      tags: ['Admin', 'Comments'],
      summary: '删除评论',
      description: '删除指定评论，需要管理员权限',
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        },
        required: ['id']
      },
      security: [{ bearerAuth: [] }]
    }
  }, async (request: FastifyRequest<{
    Params: { id: string }
  }>, reply: FastifyReply) => {
    // 检查权限
    await request.jwtVerify()
    const user = request.user as { role: string }

    if (user.role !== 'admin') {
      return reply.status(403).send({
        success: false,
        error: '需要管理员权限',
        timestamp: new Date().toISOString()
      })
    }

    const { id } = request.params

    const success = await commentsRepo.remove(id)

    if (!success) {
      return reply.status(404).send({
        success: false,
        error: '评论不存在',
        timestamp: new Date().toISOString()
      })
    }

    return reply.send({
      success: true,
      message: '评论已删除',
      timestamp: new Date().toISOString()
    })
  })
}

/**
 * 构建评论树结构
 */
function buildCommentTree(comments: Comment[]): Comment[] {
  const commentMap = new Map<string, Comment & { replies: Comment[] }>()
  const rootComments: Comment[] = []

  // 首先创建所有评论的副本并初始化 replies
  for (const comment of comments) {
    commentMap.set(comment.id, { ...comment, replies: [] })
  }

  // 然后构建树结构
  for (const comment of comments) {
    const node = commentMap.get(comment.id)!

    if (comment.parentId) {
      const parent = commentMap.get(comment.parentId)
      if (parent) {
        parent.replies.push(node)
      }
    } else {
      rootComments.push(node)
    }
  }

  return rootComments
}
