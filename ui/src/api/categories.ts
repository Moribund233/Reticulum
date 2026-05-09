import { get } from '@/utils/request'
import type { Category, ApiResponse } from '@/types'

/**
 * 获取所有分类
 * @returns Promise<Category[]>
 */
export async function getCategories(): Promise<Category[]> {
  const res = await get<ApiResponse<Category[]>>('/categories')
  return res.data || []
}

/**
 * 获取分类详情
 * @param slug - 分类 slug
 * @returns Promise<ApiResponse<Category>>
 */
export function getCategoryBySlug(slug: string): Promise<ApiResponse<Category>> {
  return get<ApiResponse<Category>>(`/categories/${slug}`)
}
