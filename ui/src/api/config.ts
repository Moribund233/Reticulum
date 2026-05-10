import request from '@/utils/request'
import type { BackendApiResponse } from '@/types'

/**
 * 背景配置接口
 */
export interface BackgroundConfig {
  url: string
  enabled: boolean
}

/**
 * 背景图片选项接口
 */
export interface BackgroundImageOption {
  id: string
  url: string
  name: string
  thumbnail?: string
}

/**
 * 获取背景配置（公共接口）
 * @returns 背景配置
 */
export function getBackgroundConfig(): Promise<BackendApiResponse<BackgroundConfig>> {
  return request.get('/config/background')
}

/**
 * 获取背景图片选项列表（公共接口）
 * @returns 背景图片选项列表
 */
export function getBackgroundImageOptions(): Promise<BackendApiResponse<BackgroundImageOption[]>> {
  return request.get('/config/background-options')
}

/**
 * 获取管理员背景配置（需要登录）
 * @returns 背景配置
 */
export function getAdminBackgroundConfig(): Promise<BackendApiResponse<BackgroundConfig>> {
  return request.get('/admin/config/background')
}

/**
 * 更新背景配置（管理员）
 * @param config - 背景配置
 * @returns 更新结果
 */
export function updateBackgroundConfig(config: Partial<BackgroundConfig>): Promise<BackendApiResponse<null>> {
  return request.put('/admin/config/background', config)
}

/**
 * 获取管理员背景图片选项列表（需要登录）
 * @returns 背景图片选项列表
 */
export function getAdminBackgroundImageOptions(): Promise<BackendApiResponse<BackgroundImageOption[]>> {
  return request.get('/admin/config/background-options')
}

/**
 * 更新背景图片选项列表（管理员）
 * @param options - 背景图片选项列表
 * @returns 更新结果
 */
export function updateBackgroundImageOptions(options: BackgroundImageOption[]): Promise<BackendApiResponse<null>> {
  return request.put('/admin/config/background-options', { options })
}

/**
 * 获取 Bing 每日图片的真实 URL
 * @param random - 是否随机获取历史图片
 * @returns Bing 图片 URL
 */
export function getBingImageUrl(random: boolean = true): Promise<BackendApiResponse<{ url: string }>> {
  return request.get('/config/bing-image', { params: { random: String(random) } })
}
