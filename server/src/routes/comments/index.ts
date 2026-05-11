import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { comments as commentsRepo, posts as postsRepo } from '../../db/repositories/index.js'
import type { CreateCommentInput } from '../../types/index.js'

/**
 * 评论相关路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取文章评论列表
   * @route GET /api/comments/:postId
   */
  fastify.get('/:postId', {
    schema: {
      tags: ['Comments'],
      summary: '获取文章评论',
      description: '获取指定文章的评论列表，以树形结构返回',
      params: {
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
                  parentId: { type: 'string', nullable: true },
                  authorName: { type: 'string' },
                  authorWebsite: { type: 'string', nullable: true },
                  content: { type: 'string' },
                  createdAt: { type: 'string' },
                  replies: {
                    type: 'array',
                    items: { type: 'object' }
                  }
                }
              }
            },
            count: { type: 'integer', description: '评论总数' },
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
  }, async (request: FastifyRequest<{ Params: { postId: string } }>, reply: FastifyReply) => {
    const { postId } = request.params

    // 检查文章是否存在
    const post = await postsRepo.findById(postId)
    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    const comments = await commentsRepo.findByPostId(postId, { onlyApproved: true })
    const count = await commentsRepo.countByPostId(postId, true)

    return reply.send({
      success: true,
      data: comments,
      count,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 创建评论
   * @route POST /api/comments
   */
  fastify.post('/', {
    schema: {
      tags: ['Comments'],
      summary: '创建评论',
      description: '为指定文章创建评论，支持回复其他评论',
      body: {
        type: 'object',
        properties: {
          postId: { type: 'string', description: '文章 ID' },
          parentId: { type: 'string', description: '父评论 ID（回复时使用）' },
          authorName: { type: 'string', minLength: 1, maxLength: 50, description: '评论者名称' },
          authorEmail: { type: 'string', format: 'email', description: '评论者邮箱' },
          authorWebsite: { type: 'string', description: '评论者网站（可选）' },
          content: { type: 'string', minLength: 1, maxLength: 2000, description: '评论内容' }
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
  }, async (request: FastifyRequest<{ Body: CreateCommentInput }>, reply: FastifyReply) => {
    const { postId, parentId, authorName, authorEmail, authorWebsite, content } = request.body

    // 检查文章是否存在
    const post = await postsRepo.findById(postId)
    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    // 检查文章是否已发布（草稿/归档不接受评论）
    if (post.status !== 'published') {
      return reply.status(400).send({
        success: false,
        error: '该文章暂未开放评论',
        timestamp: new Date().toISOString()
      })
    }

    // 检查父评论是否存在（如果是回复）
    if (parentId) {
      const parentComment = await commentsRepo.findById(parentId)
      if (!parentComment) {
        return reply.status(404).send({
          success: false,
          error: '父评论不存在',
          timestamp: new Date().toISOString()
        })
      }
      if (parentComment.postId !== postId) {
        return reply.status(400).send({
          success: false,
          error: '父评论不属于该文章',
          timestamp: new Date().toISOString()
        })
      }
    }

    // 验证输入
    if (!authorName.trim() || !content.trim()) {
      return reply.status(400).send({
        success: false,
        error: '评论者名称和内容不能为空',
        timestamp: new Date().toISOString()
      })
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(authorEmail)) {
      return reply.status(400).send({
        success: false,
        error: '邮箱格式不正确',
        timestamp: new Date().toISOString()
      })
    }

    // 创建评论（默认需要审核）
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
      message: '评论已提交，等待审核',
      data: {
        id: comment.id,
        authorName: comment.authorName,
        content: comment.content,
        createdAt: comment.createdAt
      },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除评论
   * @route DELETE /api/comments/:id
   */
  fastify.delete('/:id', {
    schema: {
      tags: ['Comments'],
      summary: '删除评论',
      description: '删除指定评论（需要管理员权限）',
      params: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '评论 ID' }
        },
        required: ['id']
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
  }, async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const { id } = request.params

    // 检查评论是否存在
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

  /**
   * 审核评论
   * @route PATCH /api/comments/:id/approve
   */
  fastify.patch('/:id/approve', {
    schema: {
      tags: ['Comments'],
      summary: '审核评论',
      description: '审核通过或拒绝评论（需要管理员权限）',
      params: {
        type: 'object',
        properties: {
          id: { type: 'string', description: '评论 ID' }
        },
        required: ['id']
      },
      body: {
        type: 'object',
        properties: {
          approved: { type: 'boolean', description: '是否通过审核' }
        },
        required: ['approved']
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
                id: { type: 'string' },
                isApproved: { type: 'boolean' }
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
  }, async (request, reply) => {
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
      data: {
        id: comment.id,
        isApproved: comment.isApproved
      },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取待审核评论列表
   * @route GET /api/comments/pending/list
   */
  fastify.get('/pending/list', {
    schema: {
      tags: ['Comments'],
      summary: '获取待审核评论',
      description: '获取待审核的评论列表（需要管理员权限）',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 20, minimum: 1, maximum: 100 }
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
                  id: { type: 'string' },
                  postId: { type: 'string' },
                  authorName: { type: 'string' },
                  authorEmail: { type: 'string' },
                  content: { type: 'string' },
                  createdAt: { type: 'string' },
                  post: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      slug: { type: 'string' }
                    }
                  }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                pageSize: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { page?: number; pageSize?: number }
  }>, reply: FastifyReply) => {
    const page = Math.max(1, request.query.page || 1)
    const pageSize = Math.min(100, Math.max(1, request.query.pageSize || 20))

    const { comments, total } = await commentsRepo.findPending(page, pageSize)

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
}
