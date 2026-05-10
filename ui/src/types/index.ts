/**
 * 文章类型定义
 */
export interface Post {
  id: string
  title: string
  slug: string
  excerpt?: string
  content: string
  coverImage?: string
  status?: 'draft' | 'published' | 'archived'
  viewCount: number
  likeCount: number
  createdAt: string
  updatedAt?: string
  publishedAt?: string
  categoryId?: string
  category?: Category
  tags?: Tag[]
  series?: {
    id: string
    title: string
    slug: string
  }
  author?: {
    id: string
    name: string
    avatar?: string
  }
}

/**
 * 分类类型定义
 */
export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  postCount: number
}

/**
 * 标签类型定义
 */
export interface Tag {
  id: string
  name: string
  slug: string
  postCount: number
}

/**
 * 用户类型定义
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
  updatedAt?: string
}

/**
 * 登录响应
 */
export interface LoginResponse {
  token: string
  user: {
    id: string
    username: string
    email: string
    displayName: string
    avatar?: string
    role: string
  }
}

/**
 * 分页响应类型
 */
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

/**
 * 后端分页响应格式
 */
export interface BackendPaginatedResponse<T> {
  success: boolean
  data: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
  timestamp: string
}

/**
 * API 响应类型
 */
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

/**
 * 后端 API 标准响应
 */
export interface BackendApiResponse<T> {
  success: boolean
  data: T
  timestamp: string
  message?: string
  error?: string
}

/**
 * 评论类型定义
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
 * 博客统计数据
 */
export interface BlogStats {
  totalPosts: number
  totalCategories: number
  totalTags: number
  totalViews: number
  totalComments: number
  pendingComments: number
  totalDrafts: number
  totalSeries: number
}

/**
 * 系列/专题类型定义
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
 * 系列详情（含文章列表）
 */
export interface SeriesDetail extends Series {
  posts: Post[]
}
