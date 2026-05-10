import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { randomUUID } from 'node:crypto'
import { tags as tagsRepo } from '../../db/repositories/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 创建标签
   * @route POST /api/admin/tags
   */
  fastify.post('/tags', {
    schema: {
      tags: ['Admin'],
      summary: '创建标签',
      description: '创建新标签（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['name', 'slug'],
        properties: {
          name: { type: 'string', minLength: 1, description: '标签名称' },
          slug: { type: 'string', minLength: 1, description: 'URL 标识' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { name, slug } = request.body as { name: string; slug: string }

    const exists = await tagsRepo.slugExists(slug)
    if (exists) {
      return reply.status(409).send({
        success: false,
        error: `标签标识 "${slug}" 已存在`,
        timestamp: new Date().toISOString()
      })
    }

    const tag = await tagsRepo.create({ id: randomUUID(), name, slug })

    fastify.cache.clear('tags:')

    return reply.status(201).send({
      success: true,
      data: tag,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 更新标签
   * @route PUT /api/admin/tags/:id
   */
  fastify.put('/tags/:id', {
    schema: {
      tags: ['Admin'],
      summary: '更新标签',
      description: '更新指定标签信息（需要管理员权限）',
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
          name: { type: 'string' },
          slug: { type: 'string' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const body = request.body as { name?: string; slug?: string }

    const tag = await tagsRepo.update(id, body)

    if (!tag) {
      return reply.status(404).send({
        success: false,
        error: '标签不存在',
        timestamp: new Date().toISOString()
      })
    }

    return reply.send({
      success: true,
      data: tag,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除标签
   * @route DELETE /api/admin/tags/:id
   */
  fastify.delete('/tags/:id', {
    schema: {
      tags: ['Admin'],
      summary: '删除标签',
      description: '删除指定标签（需要管理员权限）',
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
    const deleted = await tagsRepo.remove(id)

    if (!deleted) {
      return reply.status(404).send({
        success: false,
        error: '标签不存在',
        timestamp: new Date().toISOString()
      })
    }

    fastify.cache.clear('tags:')

    return reply.send({
      success: true,
      message: '标签已删除',
      timestamp: new Date().toISOString()
    })
  })
}
