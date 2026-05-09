import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'

/**
 * Fastify 实例类型
 */
export type AppInstance = FastifyInstance

/**
 * 请求类型
 */
export type AppRequest = FastifyRequest

/**
 * 响应类型
 */
export type AppReply = FastifyReply

/**
 * 通用 API 响应结构
 */
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  error?: string
  timestamp: string
}

/**
 * 分页响应结构
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

/**
 * 分页查询参数
 */
export interface PaginationQuery {
  page?: number
  pageSize?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

/**
 * 文章类型
 */
export interface Post {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage?: string
  author: Author
  category: Category
  tags: Tag[]
  status: 'draft' | 'published' | 'archived'
  viewCount: number
  createdAt: string
  updatedAt: string
  publishedAt?: string
}

/**
 * 作者类型
 */
export interface Author {
  id: string
  name: string
  avatar?: string
  bio?: string
  email: string
  socialLinks?: {
    github?: string
    twitter?: string
    website?: string
  }
}

/**
 * 分类类型
 */
export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  postCount: number
  createdAt: string
}

/**
 * 标签类型
 */
export interface Tag {
  id: string
  name: string
  slug: string
  postCount: number
}

/**
 * 博客统计
 */
export interface BlogStats {
  totalPosts: number
  totalCategories: number
  totalTags: number
  totalViews: number
}
