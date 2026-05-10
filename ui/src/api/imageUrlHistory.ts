import request from '@/utils/request'
import type { BackendApiResponse } from '@/types'

/**
 * 图片URL历史记录
 */
export interface ImageUrlHistory {
  id: string
  imageUrl: string
  proxyUrl: string | null
  isProxy: boolean
  finalUrl: string
  createdAt: string
}

/**
 * 创建图片URL历史记录输入
 */
export interface CreateImageUrlHistoryInput {
  imageUrl: string
  proxyUrl: string | null
  isProxy: boolean
  finalUrl: string
}

/**
 * 获取所有图片URL历史记录
 * @returns 历史记录列表
 */
export function getImageUrlHistory(): Promise<BackendApiResponse<ImageUrlHistory[]>> {
  return request.get('/admin/image-url-history')
}

/**
 * 创建图片URL历史记录
 * @param input - 创建输入
 * @returns 创建的记录
 */
export function createImageUrlHistory(input: CreateImageUrlHistoryInput): Promise<BackendApiResponse<ImageUrlHistory>> {
  return request.post('/admin/image-url-history', input)
}

/**
 * 删除图片URL历史记录
 * @param id - 记录ID
 */
export function deleteImageUrlHistory(id: string): Promise<BackendApiResponse<null>> {
  return request.delete(`/admin/image-url-history/${encodeURIComponent(id)}`)
}

/**
 * 清空所有图片URL历史记录
 */
export function clearImageUrlHistory(): Promise<BackendApiResponse<null>> {
  return request.delete('/admin/image-url-history')
}
