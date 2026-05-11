import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { posts as postsRepo } from '../../db/repositories/index.js'
import type { PostListItem, PaginatedResponse, ApiResponse } from '../../types/index.js'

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
      description: '分页获取已发布的文章列表，支持按分类和标签筛选',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 },
          category: { type: 'string', description: '分类 slug' },
          tag: { type: 'string', description: '标签 slug' }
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
                  viewCount: { type: 'integer' },
                  likeCount: { type: 'integer' },
                  createdAt: { type: 'string' },
                  publishedAt: { type: 'string' },
                  category: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      slug: { type: 'string' }
                    }
                  },
                  author: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      avatar: { type: 'string' }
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
                totalPages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: {
      page?: number
      pageSize?: number
      category?: string
      tag?: string
    }
  }>, reply: FastifyReply) => {
    const page = Math.max(1, request.query.page || 1)
    const pageSize = Math.min(100, Math.max(1, request.query.pageSize || 10))
    const { category, tag } = request.query

    const cacheKey = `posts:list:${page}:${pageSize}:${category || ''}:${tag || ''}`
    const cached = fastify.cache.get<PaginatedResponse<PostListItem>>(cacheKey)
    if (cached) return reply.send(cached)

    const result = await postsRepo.findAll(page, pageSize, {
      status: 'published',
      category,
      tag
    })

    const response: PaginatedResponse<PostListItem> = {
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set(cacheKey, response, 30_000)
    return reply.send(response)
  })

  /**
   * 获取推荐文章
   * @route GET /api/posts/featured
   */
  fastify.get('/featured', {
    schema: {
      tags: ['Posts'],
      summary: '获取推荐文章',
      description: '获取浏览量最高的推荐文章列表',
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'integer', default: 5, minimum: 1, maximum: 20 }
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
                  viewCount: { type: 'integer' },
                  likeCount: { type: 'integer' },
                  createdAt: { type: 'string' },
                  category: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      slug: { type: 'string' }
                    }
                  },
                  author: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      avatar: { type: 'string' }
                    }
                  }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { limit?: number }
  }>, reply: FastifyReply) => {
    const limit = Math.min(20, Math.max(1, request.query.limit || 5))

    const cacheKey = `posts:featured:${limit}`
    const cached = fastify.cache.get<ApiResponse<PostListItem[]>>(cacheKey)
    if (cached) return reply.send(cached)

    const featuredPosts = await postsRepo.findFeatured(limit)

    const response: ApiResponse<PostListItem[]> = {
      success: true,
      data: featuredPosts,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set(cacheKey, response, 120_000)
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
      description: '根据 slug 获取文章详细信息，包含完整内容和标签',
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
                excerpt: { type: 'string' },
                content: { type: 'string' },
                coverImage: { type: 'string' },
                status: { type: 'string' },
                viewCount: { type: 'integer' },
                likeCount: { type: 'integer' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
                publishedAt: { type: 'string' },
                category: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    slug: { type: 'string' },
                    description: { type: 'string' }
                  }
                },
                author: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    avatar: { type: 'string' },
                    bio: { type: 'string' }
                  }
                },
                tags: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      slug: { type: 'string' }
                    }
                  }
                }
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

    const cacheKey = `posts:detail:${slug}`
    const cached = fastify.cache.get<ApiResponse<unknown>>(cacheKey)
    if (cached) return reply.send(cached)

    const post = await postsRepo.findBySlug(slug)

    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    // 增加浏览量（异步，不阻塞响应）
    postsRepo.incrementViewCount(post.id).catch((err) => {
      request.log.error({ err, postId: post.id }, 'Failed to increment view count')
    })

    const response: ApiResponse<typeof post> = {
      success: true,
      data: post,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set(cacheKey, response, 60_000)
    return reply.send(response)
  })

  /**
   * 搜索文章
   * @route GET /api/posts/search
   */
  fastify.get('/search', {
    schema: {
      tags: ['Posts'],
      summary: '搜索文章',
      description: '根据关键词搜索文章，支持分页',
      querystring: {
        type: 'object',
        properties: {
          q: { type: 'string', description: '搜索关键词' },
          page: { type: 'integer', default: 1, minimum: 1 },
          pageSize: { type: 'integer', default: 10, minimum: 1, maximum: 100 }
        },
        required: ['q']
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
                  viewCount: { type: 'integer' },
                  likeCount: { type: 'integer' },
                  createdAt: { type: 'string' },
                  category: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      slug: { type: 'string' }
                    }
                  },
                  author: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      avatar: { type: 'string' }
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
                totalPages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest<{
    Querystring: { q: string; page?: number; pageSize?: number }
  }>, reply: FastifyReply) => {
    const { q } = request.query
    const page = Math.max(1, request.query.page || 1)
    const pageSize = Math.min(100, Math.max(1, request.query.pageSize || 10))

    if (!q || q.trim().length === 0) {
      return reply.status(400).send({
        success: false,
        error: '搜索关键词不能为空',
        timestamp: new Date().toISOString()
      })
    }

    const result = await postsRepo.search(q.trim(), page, pageSize)

    const response: PaginatedResponse<PostListItem> = {
      success: true,
      data: result.data,
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })

  /**
   * 点赞文章
   * @route POST /api/posts/:slug/like
   */
  fastify.post('/:slug/like', {
    schema: {
      tags: ['Posts'],
      summary: '点赞文章',
      description: '为指定文章增加点赞数',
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
  }, async (request: FastifyRequest<{ Params: { slug: string } }>, reply: FastifyReply) => {
    const { slug } = request.params

    const post = await postsRepo.findBySlug(slug)

    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    await postsRepo.incrementLikeCount(post.id)

    return reply.send({
      success: true,
      message: '点赞成功',
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取相关文章推荐
   * @route GET /api/posts/:slug/related
   */
  fastify.get('/:slug/related', {
    schema: {
      tags: ['Posts'],
      summary: '获取相关文章',
      description: '根据文章分类和标签获取相关推荐文章',
      params: {
        type: 'object',
        properties: {
          slug: { type: 'string' }
        },
        required: ['slug']
      },
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'integer', default: 5, minimum: 1, maximum: 10 }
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
                  viewCount: { type: 'integer' },
                  likeCount: { type: 'integer' },
                  createdAt: { type: 'string' },
                  category: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      slug: { type: 'string' }
                    }
                  },
                  author: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      avatar: { type: 'string' }
                    }
                  }
                }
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
  }, async (request: FastifyRequest<{
    Params: { slug: string }
    Querystring: { limit?: number }
  }>, reply: FastifyReply) => {
    const { slug } = request.params
    const limit = Math.min(10, Math.max(1, request.query.limit || 5))

    const cacheKey = `posts:related:${slug}:${limit}`
    const cached = fastify.cache.get<ApiResponse<unknown>>(cacheKey)
    if (cached) return reply.send(cached)

    const post = await postsRepo.findBySlug(slug)

    if (!post) {
      return reply.status(404).send({
        success: false,
        error: '文章不存在',
        timestamp: new Date().toISOString()
      })
    }

    const relatedPosts = await postsRepo.findRelated(post.id, limit)

    const response: ApiResponse<typeof relatedPosts> = {
      success: true,
      data: relatedPosts,
      timestamp: new Date().toISOString()
    }

    fastify.cache.set(cacheKey, response, 300_000)
    return reply.send(response)
  })
}
