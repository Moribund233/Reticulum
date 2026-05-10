import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { randomUUID } from 'node:crypto'
import { posts as postsRepo, categories as categoriesRepo, tags as tagsRepo } from '../../db/repositories/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 获取所有文章（含草稿和已归档）
   * @route GET /api/admin/posts
   */
  fastify.get('/posts', {
    schema: {
      tags: ['Admin'],
      summary: '获取所有文章',
      description: '获取所有文章列表，包含草稿和已归档（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 20, minimum: 1, maximum: 100 },
          status: { type: 'string', enum: ['draft', 'published', 'archived'] }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as { page?: number; pageSize?: number; status?: string }
    const page = Math.max(1, query.page || 1)
    const pageSize = Math.min(100, Math.max(1, query.pageSize || 20))

    const result = await postsRepo.findAll(page, pageSize, {
      status: query.status as 'draft' | 'published' | 'archived' | undefined
    })

    return reply.send({
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 创建文章
   * @route POST /api/admin/posts
   */
  fastify.post('/posts', {
    schema: {
      tags: ['Admin'],
      summary: '创建文章',
      description: '创建新文章（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['title', 'slug', 'content'],
        properties: {
          title: { type: 'string', minLength: 1, description: '文章标题' },
          slug: { type: 'string', minLength: 1, description: 'URL 标识' },
          excerpt: { type: 'string', description: '文章摘要' },
          content: { type: 'string', minLength: 1, description: '文章内容（Markdown）' },
          coverImage: { type: 'string', description: '封面图片 URL' },
          categoryId: { type: 'string', description: '分类 ID' },
          tagIds: { type: 'array', items: { type: 'string' }, description: '标签 ID 列表' },
          status: { type: 'string', enum: ['draft', 'published'], default: 'draft', description: '文章状态' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as {
      title: string
      slug: string
      excerpt?: string
      content: string
      coverImage?: string
      categoryId?: string
      tagIds?: string[]
      status?: 'draft' | 'published'
    }
    const user = request.user as { userId: string }

    const post = await postsRepo.create({
      id: randomUUID(),
      title: body.title,
      slug: body.slug,
      excerpt: body.excerpt,
      content: body.content,
      coverImage: body.coverImage,
      authorId: user.userId,
      categoryId: body.categoryId,
      status: body.status || 'draft',
      tagIds: body.tagIds
    })

    fastify.cache.clear('posts:')

    return reply.status(201).send({
      success: true,
      data: post,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取单篇文章（用于编辑）
   * @route GET /api/admin/posts/:id
   */
  fastify.get('/posts/:id', {
    schema: {
      tags: ['Admin'],
      summary: '获取文章详情（编辑）',
      description: '根据 ID 获取文章详细信息（需要管理员权限）',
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
    const post = await postsRepo.findById(id)

    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    return reply.send({
      success: true,
      data: post,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 更新文章
   * @route PUT /api/admin/posts/:id
   */
  fastify.put('/posts/:id', {
    schema: {
      tags: ['Admin'],
      summary: '更新文章',
      description: '更新指定文章的全部信息（需要管理员权限）',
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
        properties: {
          title: { type: 'string' },
          slug: { type: 'string' },
          excerpt: { type: 'string' },
          content: { type: 'string' },
          coverImage: { type: 'string' },
          categoryId: { type: 'string' },
          tagIds: { type: 'array', items: { type: 'string' } },
          status: { type: 'string', enum: ['draft', 'published', 'archived'] }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const body = request.body as {
      title?: string
      slug?: string
      excerpt?: string
      content?: string
      coverImage?: string
      categoryId?: string
      tagIds?: string[]
      status?: 'draft' | 'published' | 'archived'
    }

    const post = await postsRepo.update(id, body)

    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    fastify.cache.clear('posts:')

    return reply.send({
      success: true,
      data: post,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除文章
   * @route DELETE /api/admin/posts/:id
   */
  fastify.delete('/posts/:id', {
    schema: {
      tags: ['Admin'],
      summary: '删除文章',
      description: '删除指定文章（需要管理员权限）',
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
    const deleted = await postsRepo.remove(id)

    if (!deleted) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    fastify.cache.clear('posts:')

    return reply.send({
      success: true,
      message: '文章已删除',
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取所有分类和标签（用于编辑器下拉选择）
   * @route GET /api/admin/metadata
   */
  fastify.get('/metadata', {
    schema: {
      tags: ['Admin'],
      summary: '获取元数据',
      description: '获取所有分类和标签列表，用于文章编辑器选择（需要管理员权限）',
      security: [{ bearerAuth: [] }]
    },
    preHandler: [fastify.requireAdmin]
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const [categories, tags] = await Promise.all([
      categoriesRepo.findAll(),
      tagsRepo.findAll()
    ])

    return reply.send({
      success: true,
      data: { categories, tags },
      timestamp: new Date().toISOString()
    })
  })
}
