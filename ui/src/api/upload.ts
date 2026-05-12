import { get, post, del } from '@/utils/request'
import type { ApiResponse, BackendPaginatedResponse } from '@/types'

/**
 * 上传图片响应数据
 */
export interface UploadedImage {
  id: string
  filename: string
  originalName: string
  mimeType: string
  sizeBytes: number
  url: string
  createdAt: string
  updatedAt: string
}

/**
 * 资源代理配置
 */
export interface ResourceProxyConfig {
  enabled: boolean
  baseUrl: string
}

/**
 * 上传配置
 */
export interface UploadConfig {
  allowedTypes: string[]
  maxFileSizeMB: number
  defaultImageUrl: string
  imageBaseUrl: string
  enableLocalStorage: boolean
  resourceProxy: ResourceProxyConfig
}

/**
 * 同步结果
 */
export interface SyncResult {
  added: number
  removed: number
}

/**
 * 上传图片
 * @param file - 图片文件
 * @returns Promise<UploadedImage>
 */
export function uploadImage(file: File): Promise<ApiResponse<UploadedImage>> {
  const formData = new FormData()
  formData.append('file', file)

  return post('/upload/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 批量上传图片
 * @param files - 图片文件数组
 * @returns Promise<UploadedImage[]>
 */
export function uploadImages(files: File[]): Promise<{
  success: boolean
  data: UploadedImage[]
  errors?: Array<{
    filename: string
    error: string
  }>
  timestamp: string
}> {
  const formData = new FormData()
  files.forEach(file => {
    formData.append('files', file)
  })

  return post('/upload/images', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 获取已上传图片列表
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns Promise<BackendPaginatedResponse<UploadedImage>>
 */
export function getImages(
  page: number = 1,
  pageSize: number = 20
): Promise<BackendPaginatedResponse<UploadedImage>> {
  return get('/upload/images', { params: { page, pageSize } })
}

/**
 * 删除图片
 * @param filename - 文件名
 * @returns Promise<ApiResponse<void>>
 */
export function deleteImage(filename: string): Promise<ApiResponse<void>> {
  return del(`/upload/image/${filename}`)
}

/**
 * 获取上传配置
 * @returns Promise<ApiResponse<UploadConfig>>
 */
export function getUploadConfig(): Promise<ApiResponse<UploadConfig>> {
  return get('/upload/config')
}

/**
 * 手动触发文件系统与数据库同步
 * @returns Promise<ApiResponse<SyncResult>>
 */
export function syncImages(): Promise<ApiResponse<SyncResult>> {
  return post('/upload/sync')
}

/**
 * 格式化文件大小
 * @param bytes - 字节数
 * @returns 格式化后的字符串
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * 获取文件扩展名
 * @param filename - 文件名
 * @returns 扩展名
 */
export function getFileExtension(filename: string): string {
  const ext = filename.split('.').pop()
  return ext ? ext.toLowerCase() : ''
}

/**
 * 检查文件类型是否允许
 * @param file - 文件
 * @param allowedTypes - 允许的MIME类型列表
 * @returns 是否允许
 */
export function isAllowedFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type)
}

/**
 * 检查文件大小是否允许
 * @param file - 文件
 * @param maxSizeMB - 最大大小（MB）
 * @returns 是否允许
 */
export function isAllowedFileSize(file: File, maxSizeMB: number): boolean {
  return file.size <= maxSizeMB * 1024 * 1024
}
