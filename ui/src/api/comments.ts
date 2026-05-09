import request from '@/utils/request'
import type { Comment, ApiResponse, PaginatedResponse } from '@/types'

/**
 * 评论 API
 */

/**
 * 获取文章评论列表
 * @param postId 文章 ID
 * @returns 评论列表
 */
export function getCommentsByPostId(postId: string): Promise<ApiResponse<Comment[]> & { count: number }> {
  return request.get(`/comments/${postId}`)
}

/**
 * 创建评论
 * @param data 评论数据
 * @returns 创建结果
 */
export function createComment(data: {
  postId: string
  parentId?: string
  authorName: string
  authorEmail: string
  authorWebsite?: string
  content: string
}): Promise<ApiResponse<{ id: string; authorName: string; content: string; createdAt: string }>> {
  return request.post('/comments', data)
}

/**
 * 删除评论
 * @param id 评论 ID
 * @returns 删除结果
 */
export function deleteComment(id: string): Promise<ApiResponse<null>> {
  return request.delete(`/comments/${id}`)
}

/**
 * 审核评论
 * @param id 评论 ID
 * @param approved 是否通过
 * @returns 审核结果
 */
export function approveComment(id: string, approved: boolean): Promise<ApiResponse<{ id: string; isApproved: boolean }>> {
  return request.patch(`/comments/${id}/approve`, { approved })
}

/**
 * 获取待审核评论列表
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 评论列表
 */
export function getPendingComments(
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedResponse<Comment>> {
  return request.get('/comments/pending/list', {
    params: { page, pageSize }
  })
}
