import { get } from '@/utils/request'
import type { Tag, ApiResponse } from '@/types'

/**
 * 获取所有标签
 * @returns Promise<Tag[]>
 */
export function getTags(): Promise<Tag[]> {
  return get<Tag[]>('/tags')
}

/**
 * 获取标签详情
 * @param slug - 标签 slug
 * @returns Promise<ApiResponse<Tag>>
 */
export function getTagBySlug(slug: string): Promise<ApiResponse<Tag>> {
  return get<ApiResponse<Tag>>(`/tags/${slug}`)
}
