/**
 * 上传相关类型定义
 */

/**
 * 已上传图片类型
 */
export interface UploadedImage {
  id: string
  filename: string
  originalName: string
  mimeType: string
  sizeBytes: number
  url: string
  postId?: string
  createdAt: string
  updatedAt: string
}

/**
 * 文章图片关联类型
 */
export interface PostImage {
  id: number
  postId: string
  imageId: string
  imageUrl: string
  usageType: 'content' | 'cover'
  createdAt: string
}

/**
 * 上传配置类型
 */
export interface UploadConfig {
  allowedTypes: string[]
  maxFileSizeMB: number
  defaultImageUrl: string
  imageBaseUrl: string
  enableLocalStorage: boolean
}

/**
 * 创建图片记录输入
 */
export interface CreateImageInput {
  id: string
  filename: string
  originalName: string
  mimeType: string
  sizeBytes: number
  url: string
  postId?: string
}

/**
 * 创建文章图片关联输入
 */
export interface CreatePostImageInput {
  postId: string
  imageId: string
  imageUrl: string
  usageType: 'content' | 'cover'
}

/**
 * 登录频率限制类型
 */
export interface LoginRateLimit {
  ipAddress: string
  failedAttempts: number
  lockedUntil?: string
  lastAttemptAt: string
  createdAt: string
  updatedAt: string
}

/**
 * 系统配置类型
 */
export interface SystemConfig {
  key: string
  value: string
  updatedAt: string
}
