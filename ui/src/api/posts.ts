import { get } from '@/utils/request'
import type { Post, PaginatedResponse, ApiResponse } from '@/types'

/**
 * 获取文章列表
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns Promise<PaginatedResponse<Post>>
 */
export function getPosts(page: number = 1, pageSize: number = 10): Promise<PaginatedResponse<Post>> {
  return get<PaginatedResponse<Post>>(`/posts?page=${page}&pageSize=${pageSize}`)
}

/**
 * 获取推荐文章
 * @returns Promise<Post[]>
 */
export function getFeaturedPosts(): Promise<Post[]> {
  return get<Post[]>('/posts/featured')
}

/**
 * 获取文章详情
 * @param slug - 文章 slug
 * @returns Promise<ApiResponse<Post>>
 */
export function getPostBySlug(slug: string): Promise<ApiResponse<Post>> {
  return get<ApiResponse<Post>>(`/posts/${slug}`)
}

/**
 * 按分类获取文章
 * @param categorySlug - 分类 slug
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns Promise<PaginatedResponse<Post>>
 */
export function getPostsByCategory(
  categorySlug: string,
  page: number = 1,
  pageSize: number = 10
): Promise<PaginatedResponse<Post>> {
  return get<PaginatedResponse<Post>>(`/posts?category=${categorySlug}&page=${page}&pageSize=${pageSize}`)
}

/**
 * 按标签获取文章
 * @param tagSlug - 标签 slug
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns Promise<PaginatedResponse<Post>>
 */
export function getPostsByTag(
  tagSlug: string,
  page: number = 1,
  pageSize: number = 10
): Promise<PaginatedResponse<Post>> {
  return get<PaginatedResponse<Post>>(`/posts?tag=${tagSlug}&page=${page}&pageSize=${pageSize}`)
}

/**
 * 获取相关文章推荐
 * @param slug - 文章 slug
 * @param limit - 数量限制
 * @returns Promise<ApiResponse<Post[]>>
 */
export function getRelatedPosts(
  slug: string,
  limit: number = 5
): Promise<ApiResponse<Post[]>> {
  return get<ApiResponse<Post[]>>(`/posts/${slug}/related?limit=${limit}`)
}
