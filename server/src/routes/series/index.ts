import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { series as seriesRepo } from '../../db/repositories/index.js'
import type { Series, SeriesDetail, ApiResponse } from '../../types/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 获取所有系列
   * @route GET /api/series
   */
  fastify.get('/', {
    schema: {
      tags: ['Series'],
      summary: '获取系列列表',
      description: '获取所有文章系列/专题列表',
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
                  title: { type: 'string' },
                  slug: { type: 'string' },
                  description: { type: 'string' },
                  coverImage: { type: 'string' },
                  sortOrder: { type: 'integer' },
                  postCount: { type: 'integer' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const cached = fastify.cache.get<ApiResponse<Series[]>>('series:all')
    if (cached) return reply.send(cached)

    const allSeries = await seriesRepo.findAll()

    const response: ApiResponse<Series[]> = {
      success: true,
      data: allSeries,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set('series:all', response, 300_000)
    return reply.send(response)
  })

  /**
   * 获取系列详情（含文章列表）
   * @route GET /api/series/:slug
   */
  fastify.get('/:slug', {
    schema: {
      tags: ['Series'],
      summary: '获取系列详情',
      description: '根据 slug 获取系列详细信息及其文章列表',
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
                title: { type: 'string' },
                slug: { type: 'string' },
                description: { type: 'string' },
                coverImage: { type: 'string' },
                sortOrder: { type: 'integer' },
                postCount: { type: 'integer' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
                posts: { type: 'array' }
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

    const cacheKey = `series:detail:${slug}`
    const cached = fastify.cache.get<ApiResponse<SeriesDetail>>(cacheKey)
    if (cached) return reply.send(cached)

    const series = await seriesRepo.findBySlug(slug)

    if (!series) {
      return reply.status(404).send({
        success: false,
        error: '系列不存在',
        timestamp: new Date().toISOString()
      })
    }

    const posts = await seriesRepo.findPostsBySeriesId(series.id)

    const response: ApiResponse<SeriesDetail> = {
      success: true,
      data: { ...series, posts },
      timestamp: new Date().toISOString()
    }

    fastify.cache.set(cacheKey, response, 300_000)
    return reply.send(response)
  })
}
