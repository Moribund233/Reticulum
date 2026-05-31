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
 * 分页结果结构（内部使用）
 */
export interface PaginatedResult<T> {
  data: T[]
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
 * 作者简要信息（列表使用）
 */
export interface AuthorBrief {
  id: string
  name: string
  avatar?: string
  email?: string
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
  createdAt: string
}

/**
 * 文章类型
 */
export interface Post {
  id: string
  title: string
  slug: string
  excerpt?: string
  content: string
  coverImage?: string
  status: 'draft' | 'published' | 'archived'
  viewCount: number
  likeCount: number
  createdAt: string
  updatedAt: string
  publishedAt?: string
  category?: {
    id: string
    name: string
    slug: string
    description?: string
    postCount: number
  }
  author: Author
  tags: {
    id: string
    name: string
    slug: string
  }[]
  series?: {
    id: string
    title: string
    slug: string
  }
}

/**
 * 文章列表项（简化版）
 */
export interface PostListItem {
  id: string
  title: string
  slug: string
  excerpt?: string
  coverImage?: string
  viewCount: number
  likeCount: number
  createdAt: string
  publishedAt?: string
  category?: {
    id: string
    name: string
    slug: string
  }
  author: AuthorBrief
}

/**
 * 评论类型
 */
export interface Comment {
  id: string
  postId: string
  parentId?: string
  authorName: string
  authorEmail: string
  authorWebsite?: string
  content: string
  isApproved: boolean
  createdAt: string
  replies?: Comment[]
  post?: {
    title: string
    slug: string
  }
}

/**
 * 评论树结构（包含回复）
 */
export interface CommentWithReplies extends Comment {
  replies: CommentWithReplies[]
}

/**
 * 创建评论输入
 */
export interface CreateCommentInput {
  postId: string
  parentId?: string
  authorName: string
  authorEmail: string
  authorWebsite?: string
  content: string
  isApproved?: boolean
}

/**
 * 用户类型
 */
export interface User {
  id: string
  username: string
  email: string
  displayName?: string
  avatar?: string
  bio?: string
  role: 'admin' | 'user'
  isActive: boolean
  createdAt: string
  updatedAt: string
}

/**
 * 用户创建输入
 */
export interface UserCreateInput {
  id: string
  username: string
  email: string
  passwordHash: string
  displayName?: string
  avatar?: string
  bio?: string
  role?: 'admin' | 'user'
  isActive?: boolean
}

/**
 * 用户更新输入
 */
export interface UserUpdateInput {
  username?: string
  email?: string
  passwordHash?: string
  displayName?: string
  avatar?: string
  bio?: string
  role?: 'admin' | 'user'
  isActive?: boolean
}

/**
 * JWT Payload
 */
export interface JwtPayload {
  userId: string
  username: string
  role: string
  iat?: number
  exp?: number
}

/**
 * 博客统计
 */
export interface BlogStats {
  totalPosts: number
  totalCategories: number
  totalTags: number
  totalViews: number
  totalSeries?: number
  totalComments?: number
  pendingComments?: number
  totalDrafts?: number
}

/**
 * 系列/专题类型
 */
export interface Series {
  id: string
  title: string
  slug: string
  description?: string
  coverImage?: string
  sortOrder: number
  postCount: number
  createdAt: string
  updatedAt: string
}

/**
 * 系列详情（包含文章列表）
 */
export interface SeriesDetail extends Series {
  posts: PostListItem[]
}

/**
 * 创建系列输入
 */
export interface CreateSeriesInput {
  id: string
  title: string
  slug: string
  description?: string
  coverImage?: string
  sortOrder?: number
}

/**
 * 更新系列输入
 */
export interface UpdateSeriesInput {
  title?: string
  slug?: string
  description?: string
  coverImage?: string
  sortOrder?: number
  postIds?: string[]
}

/**
 * 博客前台配置（公开）
 */
export interface BlogPublicConfig {
  title: string
  heroTitle: string
  heroSubtitle: string
  backgroundImage: string
  backgroundEnabled: boolean
}

/**
 * 博客配置（管理后台完整版）
 */
export interface BlogConfig extends BlogPublicConfig {
  // 可扩展更多管理端专用配置项
}

// 导出上传相关类型
export * from './upload.js'
