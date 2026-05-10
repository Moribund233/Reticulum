import { get } from '@/utils/request'
import type { Series, SeriesDetail, BackendApiResponse } from '@/types'

/**
 * 获取所有系列
 */
export function getSeries(): Promise<BackendApiResponse<Series[]>> {
  return get('/series')
}

/**
 * 获取系列详情（含文章列表）
 */
export function getSeriesBySlug(slug: string): Promise<BackendApiResponse<SeriesDetail>> {
  return get(`/series/${slug}`)
}
