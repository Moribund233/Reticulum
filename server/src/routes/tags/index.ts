import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { tags as tagsRepo } from '../../db/repositories/index.js'
import type { Tag, ApiResponse } from '../../types/index.js'

/**
 * 标签相关路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取所有标签
   * @route GET /api/tags
   */
  fastify.get('/', {
    schema: {
      tags: ['Tags'],
      summary: '获取标签列表',
      description: '获取所有文章标签及其文章数量',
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
    const cached = fastify.cache.get<ApiResponse<Tag[]>>('tags:all')
    if (cached) return reply.send(cached)

    const tags = await tagsRepo.findAll()

    const response: ApiResponse<Tag[]> = {
      success: true,
      data: tags,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set('tags:all', response, 300_000)
    return reply.send(response)
  })

  /**
   * 获取单个标签
   * @route GET /api/tags/:slug
   */
  fastify.get('/:slug', {
    schema: {
      tags: ['Tags'],
      summary: '获取标签详情',
      description: '根据 slug 获取标签详细信息',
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

    const tag = await tagsRepo.findBySlug(slug)

    if (!tag) {
      return reply.status(404).send({
        success: false,
        error: '标签不存在',
        timestamp: new Date().toISOString()
      })
    }

    const response: ApiResponse<Tag> = {
      success: true,
      data: tag,
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })
}
