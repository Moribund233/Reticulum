import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { Post, PaginatedResponse, PaginationQuery } from '../../types/index.js'

/**
 * 文章相关路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {

  /**
   * 获取文章列表
   * @route GET /api/posts
   */
  fastify.get('/', {
    schema: {
      tags: ['Posts'],
      summary: '获取文章列表',
      description: '分页获取已发布的文章列表',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', default: 1 },
          pageSize: { type: 'number', default: 10 },
          category: { type: 'string' },
          tag: { type: 'string' }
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
                  title: { type: 'string' },
                  slug: { type: 'string' },
                  excerpt: { type: 'string' },
                  coverImage: { type: 'string' },
                  createdAt: { type: 'string' },
                  viewCount: { type: 'number' }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'number' },
                pageSize: { type: 'number' },
                total: { type: 'number' },
                totalPages: { type: 'number' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{ Querystring: PaginationQuery }>, reply: FastifyReply) => {
    const { page = 1, pageSize = 10 } = request.query

    // TODO: 从数据库获取真实数据
    const mockPosts: Partial<Post>[] = [
      {
        id: '1',
        title: '九种内部排序算法的Java实现及其性能测试',
        slug: 'java-sorting-algorithms',
        excerpt: '九种内部排序算法的Java实现及其性能测试。本文详细介绍了冒泡排序、选择排序、插入排序...',
        coverImage: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
        createdAt: '2024-09-26T10:00:00Z',
        viewCount: 1250
      },
      {
        id: '2',
        title: 'Editor.md 目录使用指南',
        slug: 'editor-md-guide',
        excerpt: 'Editor.md 是一款开源的、可嵌入的 Markdown 在线编辑器...',
        coverImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop',
        createdAt: '2024-10-01T08:30:00Z',
        viewCount: 890
      }
    ]

    const total = 13
    const totalPages = Math.ceil(total / pageSize)

    const response: PaginatedResponse<Partial<Post>> = {
      success: true,
      data: mockPosts,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })

  /**
   * 获取单篇文章
   * @route GET /api/posts/:slug
   */
  fastify.get('/:slug', {
    schema: {
      tags: ['Posts'],
      summary: '获取文章详情',
      description: '根据 slug 获取文章详细信息',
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
    const post: Partial<Post> = {
      id: '1',
      title: '九种内部排序算法的Java实现及其性能测试',
      slug,
      excerpt: '九种内部排序算法的Java实现及其性能测试...',
      content: '# 排序算法\n\n本文介绍九种内部排序算法...',
      coverImage: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
      createdAt: '2024-09-26T10:00:00Z',
      updatedAt: '2024-09-26T10:00:00Z',
      viewCount: 1250
    }

    return reply.send({
      success: true,
      data: post,
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取推荐文章
   * @route GET /api/posts/featured
   */
  fastify.get('/featured', {
    schema: {
      tags: ['Posts'],
      summary: '获取推荐文章',
      description: '获取首页展示的推荐文章'
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    // TODO: 从数据库获取真实数据
    const featuredPost: Partial<Post> = {
      id: '1',
      title: '九种内部排序算法的Java实现及其性能测试',
      slug: 'java-sorting-algorithms',
      excerpt: '九种内部排序算法的Java实现及其性能测试。本文详细介绍了冒泡排序、选择排序、插入排序、希尔排序、归并排序、快速排序、堆排序、计数排序和基数排序的实现原理...',
      coverImage: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop',
      createdAt: '2024-09-26T10:00:00Z',
      viewCount: 1250
    }

    return reply.send({
      success: true,
      data: featuredPost,
      timestamp: new Date().toISOString()
    })
  })
}
