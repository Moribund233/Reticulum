import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { categories as categoriesRepo } from '../../db/repositories/index.js'
import type { Category, ApiResponse } from '../../types/index.js'

/**
 * 分类相关路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取所有分类
   * @route GET /api/categories
   */
  fastify.get('/', {
    schema: {
      tags: ['Categories'],
      summary: '获取分类列表',
      description: '获取所有文章分类及其文章数量',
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
                  name: { type: 'string' },
                  slug: { type: 'string' },
                  description: { type: 'string' },
                  postCount: { type: 'integer' },
                  createdAt: { type: 'string' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const cached = fastify.cache.get<ApiResponse<Category[]>>('categories:all')
    if (cached) return reply.send(cached)

    const categories = await categoriesRepo.findAll()

    const response: ApiResponse<Category[]> = {
      success: true,
      data: categories,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set('categories:all', response, 300_000)
    return reply.send(response)
  })

  /**
   * 获取单个分类
   * @route GET /api/categories/:slug
   */
  fastify.get('/:slug', {
    schema: {
      tags: ['Categories'],
      summary: '获取分类详情',
      description: '根据 slug 获取分类详细信息',
      params: {
        type: 'object',
        properties: {
          slug: { type: 'string' }
        },
        required: ['slug']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                slug: { type: 'string' },
                description: { type: 'string' },
                postCount: { type: 'integer' },
                createdAt: { type: 'string' }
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
  }, async (request: FastifyRequest<{ Params: { slug: string } }>, reply: FastifyReply) => {
    const { slug } = request.params

    const category = await categoriesRepo.findBySlug(slug)

    if (!category) {
      return reply.status(404).send({
        success: false,
        error: '分类不存在',
        timestamp: new Date().toISOString()
      })
    }

    const response: ApiResponse<Category> = {
      success: true,
      data: category,
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })
}
