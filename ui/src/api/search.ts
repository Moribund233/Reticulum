import { get, post } from '@/utils/request'
import type { Post, PaginatedResponse, ApiResponse } from '@/types'

/**
 * 搜索文章
 * @param query - 搜索关键词
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns Promise<PaginatedResponse<Post>>
 */
export function searchPosts(
  query: string,
  page: number = 1,
  pageSize: number = 10
): Promise<PaginatedResponse<Post>> {
  return get<PaginatedResponse<Post>>(`/posts/search?q=${encodeURIComponent(query)}&page=${page}&pageSize=${pageSize}`)
}

/**
 * 点赞文章
 * @param slug - 文章 slug
 * @returns Promise<ApiResponse<{ message: string }>>
 */
export function likePost(slug: string): Promise<ApiResponse<{ message: string }>> {
  return post<ApiResponse<{ message: string }>>(`/posts/${slug}/like`)
}
