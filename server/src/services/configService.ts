import { configs } from '../db/repositories/index.js'
import type { UploadConfig } from '../types/index.js'

/**
 * 配置服务层
 * 提供带缓存的配置管理功能
 */

// 缓存配置项（1分钟TTL）
interface CacheEntry<T> {
  value: T
  expiry: number
}

const configCache = new Map<string, CacheEntry<unknown>>()
const DEFAULT_CACHE_TTL = 60 * 1000 // 1分钟

/**
 * 延迟初始化 uapi 客户端
 * 避免在服务器启动时阻塞
 */
let _uapiClient: import('uapi-sdk-typescript').UapiClient | null = null

async function getUapiClient(): Promise<import('uapi-sdk-typescript').UapiClient> {
  if (!_uapiClient) {
    const { UapiClient } = await import('uapi-sdk-typescript')
    _uapiClient = new UapiClient('https://uapis.cn')
    // 禁用请求日志
    const axiosInstance = (_uapiClient as unknown as { client?: { interceptors?: { request: { clear: () => void }; response: { clear: () => void } } } }).client
    if (axiosInstance?.interceptors) {
      axiosInstance.interceptors.request.clear()
      axiosInstance.interceptors.response.clear()
    }
  }
  return _uapiClient
}

/**
 * 默认上传配置
 */
export const DEFAULT_UPLOAD_CONFIG: UploadConfig = {
  allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  maxFileSizeMB: 5,
  defaultImageUrl: 'https://uapis.cn/api/v1/image/bing-daily?random=true',
  imageBaseUrl: '/uploads/images',
  enableLocalStorage: true,
  resourceProxy: {
    enabled: false,
    baseUrl: ''
  }
}

/**
 * 从 uapis 获取 Bing 每日图片的真实 URL
 * @param random 是否随机获取历史图片
 * @returns Bing 图片的真实 URL
 */
export async function getBingImageUrl(random: boolean = true): Promise<string> {
  try {
    const client = await getUapiClient()
    const response = await client.image.getImageBingDaily({
      format: 'json',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any)

    // uapis 返回的数据格式: { url: string }
    return (response as { url: string }).url
  } catch (error) {
    console.error('获取 Bing 图片 URL 失败:', error)
    // 返回默认的 API URL 作为后备
    return random
      ? 'https://uapis.cn/api/v1/image/bing-daily?random=true'
      : 'https://uapis.cn/api/v1/image/bing-daily'
  }
}

/**
 * 从缓存获取配置
 * @param key 缓存键
 * @returns 缓存值或undefined
 */
function getFromCache<T>(key: string): T | undefined {
  const entry = configCache.get(key)
  if (!entry) {
    return undefined
  }

  // 检查是否过期
  if (Date.now() > entry.expiry) {
    configCache.delete(key)
    return undefined
  }

  return entry.value as T
}

/**
 * 设置缓存
 * @param key 缓存键
 * @param value 缓存值
 * @param ttl 过期时间（毫秒）
 */
function setCache<T>(key: string, value: T, ttl: number = DEFAULT_CACHE_TTL): void {
  configCache.set(key, {
    value,
    expiry: Date.now() + ttl
  })
}

/**
 * 清除配置缓存
 * @param key 特定缓存键，不传则清除所有
 */
export function clearCache(key?: string): void {
  if (key) {
    configCache.delete(key)
  } else {
    configCache.clear()
  }
}

/**
 * 获取上传配置
 * @returns 上传配置对象
 */
export async function getUploadConfig(): Promise<UploadConfig> {
  const cacheKey = 'uploadConfig'

  // 尝试从缓存获取
  const cached = getFromCache<UploadConfig>(cacheKey)
  if (cached) {
    return cached
  }

  // 从数据库获取
  const config: UploadConfig = { ...DEFAULT_UPLOAD_CONFIG }

  const allowedTypes = await configs.get('upload.allowedTypes')
  if (allowedTypes) {
    try {
      config.allowedTypes = JSON.parse(allowedTypes)
    } catch {
      // 使用默认值
    }
  }

  const maxFileSizeMB = await configs.get('upload.maxFileSizeMB')
  if (maxFileSizeMB) {
    config.maxFileSizeMB = parseInt(maxFileSizeMB, 10) || DEFAULT_UPLOAD_CONFIG.maxFileSizeMB
  }

  const defaultImageUrl = await configs.get('upload.defaultImageUrl')
  if (defaultImageUrl) {
    config.defaultImageUrl = defaultImageUrl
  }

  const imageBaseUrl = await configs.get('upload.imageBaseUrl')
  if (imageBaseUrl) {
    config.imageBaseUrl = imageBaseUrl
  }

  const enableLocalStorage = await configs.get('upload.enableLocalStorage')
  if (enableLocalStorage !== null) {
    config.enableLocalStorage = enableLocalStorage === 'true'
  }

  // 写入缓存
  setCache(cacheKey, config)

  return config
}

/**
 * 更新上传配置
 * @param config 上传配置对象
 */
export async function updateUploadConfig(config: Partial<UploadConfig>): Promise<void> {
  const updates: Record<string, string> = {}

  if (config.allowedTypes !== undefined) {
    updates['upload.allowedTypes'] = JSON.stringify(config.allowedTypes)
  }
  if (config.maxFileSizeMB !== undefined) {
    updates['upload.maxFileSizeMB'] = String(config.maxFileSizeMB)
  }
  if (config.defaultImageUrl !== undefined) {
    updates['upload.defaultImageUrl'] = config.defaultImageUrl
  }
  if (config.imageBaseUrl !== undefined) {
    updates['upload.imageBaseUrl'] = config.imageBaseUrl
  }
  if (config.enableLocalStorage !== undefined) {
    updates['upload.enableLocalStorage'] = String(config.enableLocalStorage)
  }

  await configs.setMany(updates)

  // 清除缓存
  clearCache('uploadConfig')
}

/**
 * 清除上传配置缓存
 */
export function clearUploadConfigCache(): void {
  clearCache('uploadConfig')
}

/**
 * 获取通用配置
 * @param key 配置键
 * @param defaultValue 默认值
 * @returns 配置值
 */
export async function getConfig<T>(key: string, defaultValue?: T): Promise<T | null> {
  const cacheKey = `config:${key}`

  // 尝试从缓存获取
  const cached = getFromCache<T>(cacheKey)
  if (cached !== undefined) {
    return cached
  }

  // 从数据库获取
  const value = await configs.get(key)

  if (value === null) {
    return defaultValue ?? null
  }

  // 尝试解析JSON
  let parsedValue: T
  try {
    parsedValue = JSON.parse(value) as T
  } catch {
    parsedValue = value as unknown as T
  }

  // 写入缓存
  setCache(cacheKey, parsedValue)

  return parsedValue
}

/**
 * 设置通用配置
 * @param key 配置键
 * @param value 配置值
 */
export async function setConfig<T>(key: string, value: T): Promise<void> {
  const stringValue = typeof value === 'string' ? value : JSON.stringify(value)
  await configs.set(key, stringValue)

  // 清除缓存
  clearCache(`config:${key}`)
}

/**
 * 获取博客标题
 * @returns 博客标题
 */
export async function getBlogTitle(): Promise<string> {
  return (await getConfig<string>('blog.title')) || 'Reticulum Blog'
}

/**
 * 获取Hero标题
 * @returns Hero标题
 */
export async function getHeroTitle(): Promise<string> {
  return (await getConfig<string>('blog.heroTitle')) || 'Reticulum'
}

/**
 * 获取Hero副标题
 * @returns Hero副标题
 */
export async function getHeroSubtitle(): Promise<string> {
  return (await getConfig<string>('blog.heroSubtitle')) || '一个基于 Vue3 + Fastify 的现代博客系统'
}

/**
 * 背景图片选项
 */
export interface BackgroundImageOption {
  id: string
  url: string
  name: string
  thumbnail?: string
}

/**
 * 获取背景图片配置
 * @returns 背景图片URL和启用状态
 */
export async function getBackgroundConfig(): Promise<{ url: string; enabled: boolean }> {
  const url = (await getConfig<string>('blog.backgroundImage')) || ''
  const enabled = (await getConfig<string>('blog.backgroundEnabled')) === 'true'
  return { url, enabled }
}

/**
 * 设置背景图片配置
 * @param url 背景图片URL
 * @param enabled 是否启用
 */
export async function setBackgroundConfig(url: string, enabled: boolean): Promise<void> {
  await configs.setMany({
    'blog.backgroundImage': url,
    'blog.backgroundEnabled': String(enabled)
  })
  clearCache('config:blog.backgroundImage')
  clearCache('config:blog.backgroundEnabled')
}

/**
 * 获取背景图片列表（管理员配置的可选背景）
 * @returns 背景图片选项列表
 */
export async function getBackgroundImageOptions(): Promise<BackgroundImageOption[]> {
  const options = await getConfig<BackgroundImageOption[]>('blog.backgroundOptions', [])
  return options || []
}

/**
 * 设置背景图片列表（管理员配置）
 * @param options 背景图片选项列表
 */
export async function setBackgroundImageOptions(options: BackgroundImageOption[]): Promise<void> {
  await setConfig('blog.backgroundOptions', options)
}

/**
 * 获取当前用户选择的背景图片（从 localStorage 或默认）
 * @returns 用户选择的背景图片URL
 */
export async function getUserSelectedBackground(): Promise<string | null> {
  // 返回当前配置的背景图片URL，用户选择由前端 localStorage 处理
  const config = await getBackgroundConfig()
  return config.enabled ? config.url : null
}

/**
 * 初始化默认配置
 * 在应用启动时调用
 */
export async function initializeDefaultConfigs(): Promise<void> {
  // 检查并初始化上传配置
  const uploadKeys = [
    'upload.allowedTypes',
    'upload.maxFileSizeMB',
    'upload.defaultImageUrl',
    'upload.imageBaseUrl',
    'upload.enableLocalStorage'
  ]

  for (const key of uploadKeys) {
    const exists = await configs.exists(key)
    if (!exists) {
      let value: string
      switch (key) {
        case 'upload.allowedTypes':
          value = JSON.stringify(DEFAULT_UPLOAD_CONFIG.allowedTypes)
          break
        case 'upload.maxFileSizeMB':
          value = String(DEFAULT_UPLOAD_CONFIG.maxFileSizeMB)
          break
        case 'upload.defaultImageUrl':
          value = DEFAULT_UPLOAD_CONFIG.defaultImageUrl
          break
        case 'upload.imageBaseUrl':
          value = DEFAULT_UPLOAD_CONFIG.imageBaseUrl
          break
        case 'upload.enableLocalStorage':
          value = String(DEFAULT_UPLOAD_CONFIG.enableLocalStorage)
          break
        default:
          value = ''
      }
      await configs.set(key, value)
    }
  }

  // 检查并初始化博客配置
  const blogKeys = [
    { key: 'blog.title', value: 'Reticulum Blog' },
    { key: 'blog.heroTitle', value: 'Reticulum' },
    { key: 'blog.heroSubtitle', value: '一个基于 Vue3 + Fastify 的现代博客系统' },
    { key: 'blog.backgroundImage', value: '' },
    { key: 'blog.backgroundEnabled', value: 'false' }
  ]

  for (const { key, value } of blogKeys) {
    const exists = await configs.exists(key)
    if (!exists) {
      await configs.set(key, value)
    }
  }
}
