import request from '@/utils/request'
import type {
  Post,
  Category,
  Tag,
  Comment,
  BlogStats,
  BackendApiResponse,
  BackendPaginatedResponse
} from '@/types'

/**
 * 管理后台 API
 */

/** 获取统计数据 */
export function getStats(): Promise<BackendApiResponse<BlogStats>> {
  return request.get('/admin/stats')
}

/** 获取元数据（分类+标签，用于编辑器） */
export function getMetadata(): Promise<BackendApiResponse<{ categories: Category[]; tags: Tag[] }>> {
  return request.get('/admin/metadata')
}

/** 文章管理 */
export function getAdminPosts(params: {
  page?: number
  pageSize?: number
  status?: string
}): Promise<BackendPaginatedResponse<Post>> {
  return request.get('/admin/posts', { params })
}

export function getAdminPost(id: string): Promise<BackendApiResponse<Post>> {
  return request.get(`/admin/posts/${id}`)
}

export function createAdminPost(data: {
  title: string
  slug: string
  excerpt?: string
  content: string
  coverImage?: string
  categoryId?: string
  tagIds?: string[]
  status?: string
}): Promise<BackendApiResponse<Post>> {
  return request.post('/admin/posts', data)
}

export function updateAdminPost(
  id: string,
  data: Partial<{
    title: string
    slug: string
    excerpt: string
    content: string
    coverImage: string
    categoryId: string
    tagIds: string[]
    status: string
  }>
): Promise<BackendApiResponse<Post>> {
  return request.put(`/admin/posts/${id}`, data)
}

export function deleteAdminPost(id: string): Promise<BackendApiResponse<null>> {
  return request.delete(`/admin/posts/${id}`)
}

/** 分类管理 */
export function createAdminCategory(data: {
  name: string
  slug: string
  description?: string
}): Promise<BackendApiResponse<Category>> {
  return request.post('/admin/categories', data)
}

export function updateAdminCategory(
  id: string,
  data: { name?: string; slug?: string; description?: string }
): Promise<BackendApiResponse<Category>> {
  return request.put(`/admin/categories/${id}`, data)
}

export function deleteAdminCategory(id: string): Promise<BackendApiResponse<null>> {
  return request.delete(`/admin/categories/${id}`)
}

/** 标签管理 */
export function createAdminTag(data: {
  name: string
  slug: string
}): Promise<BackendApiResponse<Tag>> {
  return request.post('/admin/tags', data)
}

export function updateAdminTag(
  id: string,
  data: { name?: string; slug?: string }
): Promise<BackendApiResponse<Tag>> {
  return request.put(`/admin/tags/${id}`, data)
}

export function deleteAdminTag(id: string): Promise<BackendApiResponse<null>> {
  return request.delete(`/admin/tags/${id}`)
}

/** 评论管理 */
export function getAdminComments(params: {
  page?: number
  pageSize?: number
  approved?: string
}): Promise<{ success: boolean; data: Comment[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }> {
  return request.get('/admin/comments', { params })
}

export function approveComment(
  id: string,
  approved: boolean
): Promise<BackendApiResponse<{ id: string; isApproved: boolean }>> {
  return request.patch(`/admin/comments/${id}/approve`, { approved })
}

export function deleteComment(id: string): Promise<BackendApiResponse<null>> {
  return request.delete(`/admin/comments/${id}`)
}

/** 图片上传 */
export function uploadImage(file: File): Promise<BackendApiResponse<{
  url: string
  filename: string
  originalName: string
  size: number
  mimeType: string
}>> {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/upload/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/** 数据导出 */
export function exportJson(): Promise<BackendApiResponse<{
  posts: unknown[]
  categories: unknown[]
  tags: unknown[]
  comments: unknown[]
  exportedAt: string
}>> {
  return request.get('/admin/export/json')
}

export function exportMarkdown(status: 'all' | 'published' | 'draft' = 'all'): Promise<Blob> {
  return request.get('/admin/export/markdown', {
    params: { status },
    responseType: 'blob'
  })
}
