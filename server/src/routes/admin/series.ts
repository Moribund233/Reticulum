import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { randomUUID } from 'node:crypto'
import { series as seriesRepo } from '../../db/repositories/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 创建系列
   * @route POST /api/admin/series
   */
  fastify.post('/series', {
    schema: {
      tags: ['Admin'],
      summary: '创建系列',
      description: '创建新系列/专题（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['title', 'slug'],
        properties: {
          title: { type: 'string', minLength: 1, description: '系列标题' },
          slug: { type: 'string', minLength: 1, description: 'URL 标识' },
          description: { type: 'string', description: '系列描述' },
          coverImage: { type: 'string', description: '封面图片 URL' },
          sortOrder: { type: 'integer', description: '排序权重' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { title, slug, description, coverImage, sortOrder } = request.body as {
      title: string; slug: string; description?: string; coverImage?: string; sortOrder?: number
    }

    const exists = await seriesRepo.slugExists(slug)
    if (exists) {
      return reply.status(409).send({
        success: false,
        error: `系列标识 "${slug}" 已存在`,
        timestamp: new Date().toISOString()
      })
    }

    const series = await seriesRepo.create({
      id: randomUUID(),
      title,
      slug,
      description,
      coverImage,
      sortOrder
    })

    fastify.cache.clear('series:')

    return reply.status(201).send({
      success: true,
      data: series,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 更新系列
   * @route PUT /api/admin/series/:id
   */
  fastify.put('/series/:id', {
    schema: {
      tags: ['Admin'],
      summary: '更新系列',
      description: '更新指定系列信息（需要管理员权限）',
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
          description: { type: 'string' },
          coverImage: { type: 'string' },
          sortOrder: { type: 'integer' },
          postIds: { type: 'array', items: { type: 'string' }, description: '文章 ID 列表（排序）' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const body = request.body as {
      title?: string; slug?: string; description?: string; coverImage?: string; sortOrder?: number; postIds?: string[]
    }

    const series = await seriesRepo.update(id, body)

    if (!series) {
      return reply.status(404).send({
        success: false,
        error: '系列不存在',
        timestamp: new Date().toISOString()
      })
    }

    fastify.cache.clear('series:')

    return reply.send({
      success: true,
      data: series,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除系列
   * @route DELETE /api/admin/series/:id
   */
  fastify.delete('/series/:id', {
    schema: {
      tags: ['Admin'],
      summary: '删除系列',
      description: '删除指定系列（需要管理员权限）',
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
    const deleted = await seriesRepo.remove(id)

    if (!deleted) {
      return reply.status(404).send({
        success: false,
        error: '系列不存在',
        timestamp: new Date().toISOString()
      })
    }

    fastify.cache.clear('series:')

    return reply.send({
      success: true,
      message: '系列已删除',
      timestamp: new Date().toISOString()
    })
  })
}
