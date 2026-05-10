import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { randomUUID } from 'node:crypto'
import { categories as categoriesRepo } from '../../db/repositories/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 创建分类
   * @route POST /api/admin/categories
   */
  fastify.post('/categories', {
    schema: {
      tags: ['Admin'],
      summary: '创建分类',
      description: '创建新分类（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['name', 'slug'],
        properties: {
          name: { type: 'string', minLength: 1, description: '分类名称' },
          slug: { type: 'string', minLength: 1, description: 'URL 标识' },
          description: { type: 'string', description: '分类描述' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { name, slug, description } = request.body as {
      name: string
      slug: string
      description?: string
    }

    const exists = await categoriesRepo.slugExists(slug)
    if (exists) {
      return reply.status(409).send({
        success: false,
        error: `分类标识 "${slug}" 已存在`,
        timestamp: new Date().toISOString()
      })
    }

    const category = await categoriesRepo.create({
      id: randomUUID(),
      name,
      slug,
      description
    })

    fastify.cache.clear('categories:')

    return reply.status(201).send({
      success: true,
      data: category,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 更新分类
   * @route PUT /api/admin/categories/:id
   */
  fastify.put('/categories/:id', {
    schema: {
      tags: ['Admin'],
      summary: '更新分类',
      description: '更新指定分类信息（需要管理员权限）',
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
          slug: { type: 'string' },
          description: { type: 'string' }
        }
      }
    },
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string }
    const body = request.body as { name?: string; slug?: string; description?: string }

    const category = await categoriesRepo.update(id, body)

    if (!category) {
      return reply.status(404).send({
        success: false,
        error: '分类不存在',
        timestamp: new Date().toISOString()
      })
    }

    return reply.send({
      success: true,
      data: category,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 删除分类
   * @route DELETE /api/admin/categories/:id
   */
  fastify.delete('/categories/:id', {
    schema: {
      tags: ['Admin'],
      summary: '删除分类',
      description: '删除指定分类（需要管理员权限）',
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
    const deleted = await categoriesRepo.remove(id)

    if (!deleted) {
      return reply.status(404).send({
        success: false,
        error: '分类不存在',
        timestamp: new Date().toISOString()
      })
    }

    fastify.cache.clear('categories:')

    return reply.send({
      success: true,
      message: '分类已删除',
      timestamp: new Date().toISOString()
    })
  })
}
