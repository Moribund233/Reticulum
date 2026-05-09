import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { Category } from '../../types/index.js'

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
                  postCount: { type: 'number' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    // TODO: 从数据库获取真实数据
    const categories: Partial<Category>[] = [
      { id: '1', name: 'android', slug: 'android', postCount: 0 },
      { id: '2', name: 'windows', slug: 'windows', postCount: 0 },
      { id: '3', name: 'linux', slug: 'linux', postCount: 0 },
      { id: '4', name: 'macos', slug: 'macos', postCount: 0 },
      { id: '5', name: 'bulma', slug: 'bulma', postCount: 0 },
      { id: '6', name: 'sql', slug: 'sql', postCount: 0 },
      { id: '7', name: 'Java', slug: 'java', postCount: 5 },
      { id: '8', name: 'Coding', slug: 'coding', postCount: 5 },
      { id: '9', name: 'git', slug: 'git', postCount: 0 }
    ]

    return reply.send({
      success: true,
      data: categories,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取分类详情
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
      }
    }
  }, async (request: FastifyRequest<{ Params: { slug: string } }>, reply: FastifyReply) => {
    const { slug } = request.params

    // TODO: 从数据库获取真实数据
    const category: Partial<Category> = {
      id: '7',
      name: 'Java',
      slug,
      description: 'Java 编程语言相关文章',
      postCount: 5,
      createdAt: '2024-01-01T00:00:00Z'
    }

    return reply.send({
      success: true,
      data: category,
      timestamp: new Date().toISOString()
    })
  })
}
