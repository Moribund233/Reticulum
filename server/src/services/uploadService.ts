import { mkdir, readdir, stat, unlink } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import path from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import { images } from '../db/repositories/index.js'
import { getUploadConfig, DEFAULT_UPLOAD_CONFIG } from './configService.js'
import type { UploadedImage, CreateImageInput, PaginatedResult } from '../types/index.js'
import type { MultipartFile } from '@fastify/multipart'

/**
 * 上传服务层
 * 处理文件上传、验证、存储和数据库同步
 *
 * TODO: 静态资源服务架构演进计划
 * =====================================
 * 当前: Fastify @fastify/static 直接提供静态文件服务
 * 未来: 支持Nginx反向代理静态资源
 *
 * 迁移步骤:
 * 1. 配置环境变量 STATIC_PROXY_ENABLED=true 启用代理模式
 * 2. 配置 STATIC_PROXY_URL 指向Nginx/CDN地址 (如: https://cdn.example.com)
 * 3. 停用Fastify静态文件插件 (注释掉 app.ts 中的 staticPlugin 注册)
 * 4. Nginx配置示例:
 *    location /uploads/ {
 *        alias /var/www/reticulum/uploads/;
 *        expires 30d;
 *        add_header Cache-Control "public, immutable";
 *    }
 */

// 上传目录配置
const UPLOAD_DIR = 'uploads/images'
const PUBLIC_PATH = '/uploads/images'

// 静态资源代理配置 (预留)
const STATIC_PROXY_ENABLED = process.env.STATIC_PROXY_ENABLED === 'true'
const STATIC_PROXY_URL = process.env.STATIC_PROXY_URL || ''

/**
 * 确保上传目录存在
 * @returns 上传目录绝对路径
 */
export async function ensureUploadDir(): Promise<string> {
  const uploadPath = path.join(process.cwd(), UPLOAD_DIR)
  await mkdir(uploadPath, { recursive: true })
  return uploadPath
}

/**
 * 获取上传目录路径
 * @returns 上传目录绝对路径
 */
export function getUploadDir(): string {
  return path.join(process.cwd(), UPLOAD_DIR)
}

/**
 * 生成加密安全的随机文件名
 * @param ext 文件扩展名
 * @returns 随机文件名
 */
export function generateSecureFileName(ext: string): string {
  const random = randomBytes(16).toString('hex')
  const timestamp = Date.now()
  return `${timestamp}-${random}${ext.toLowerCase()}`
}

/**
 * 验证文件名是否安全（防止路径穿越）
 * @param filename 文件名
 * @returns 是否安全
 */
export function isValidFilename(filename: string): boolean {
  // 禁止包含路径分隔符
  if (filename.includes('/') || filename.includes('\\')) {
    return false
  }
  // 禁止以.开头（隐藏文件）
  if (filename.startsWith('.')) {
    return false
  }
  // 禁止包含null字节
  if (filename.includes('\0')) {
    return false
  }
  // 只允许字母、数字、下划线、连字符和点
  return /^[a-zA-Z0-9_.-]+$/.test(filename)
}

/**
 * 清理文件名
 * @param filename 原始文件名
 * @returns 清理后的文件名
 */
export function sanitizeFilename(filename: string): string {
  // 移除路径部分
  const basename = path.basename(filename)
  // 移除危险字符
  return basename.replace(/[^a-zA-Z0-9_.-]/g, '_')
}

/**
 * 验证文件类型
 * @param mimetype MIME类型
 * @param allowedTypes 允许的MIME类型列表
 * @returns 是否允许
 */
export function validateFileType(mimetype: string, allowedTypes?: string[]): boolean {
  const types = allowedTypes || DEFAULT_UPLOAD_CONFIG.allowedTypes
  return types.includes(mimetype)
}

/**
 * 验证文件大小
 * @param size 文件大小（字节）
 * @param maxSizeMB 最大大小（MB）
 * @returns 是否允许
 */
export function validateFileSize(size: number, maxSizeMB?: number): boolean {
  const maxSize = (maxSizeMB || DEFAULT_UPLOAD_CONFIG.maxFileSizeMB) * 1024 * 1024
  return size <= maxSize
}

/**
 * 获取文件扩展名
 * @param filename 文件名
 * @returns 扩展名（包含点）
 */
export function getFileExtension(filename: string): string {
  const ext = path.extname(filename)
  return ext || '.bin'
}

/**
 * 保存上传文件到磁盘
 * @param file MultipartFile对象
 * @param filename 目标文件名
 * @returns 文件大小
 */
export async function saveFile(file: MultipartFile, filename: string): Promise<number> {
  const uploadDir = await ensureUploadDir()
  const filePath = path.join(uploadDir, filename)

  const writeStream = createWriteStream(filePath)
  await pipeline(file.file, writeStream)

  const stats = await stat(filePath)
  return stats.size
}

/**
 * 删除文件
 * @param filename 文件名
 * @returns 是否成功删除
 */
export async function deleteFile(filename: string): Promise<boolean> {
  if (!isValidFilename(filename)) {
    return false
  }

  try {
    const uploadDir = getUploadDir()
    const filePath = path.join(uploadDir, filename)
    await unlink(filePath)
    return true
  } catch {
    return false
  }
}

/**
 * 构建文件访问URL
 * @param filename 文件名
 * @param baseUrl 基础URL
 * @returns 完整URL
 *
 * 支持两种模式:
 * 1. 直连模式: 通过Fastify静态文件服务访问 (默认)
 * 2. 代理模式: 通过Nginx/CDN代理访问 (配置 STATIC_PROXY_ENABLED=true)
 */
export function buildFileUrl(filename: string, baseUrl?: string): string {
  // 代理模式: 使用外部CDN/Nginx地址
  if (STATIC_PROXY_ENABLED && STATIC_PROXY_URL) {
    return `${STATIC_PROXY_URL}${PUBLIC_PATH}/${filename}`
  }

  // 直连模式: 使用应用服务器地址
  const imageBaseUrl = baseUrl || process.env.APP_URL || ''
  return `${imageBaseUrl}${PUBLIC_PATH}/${filename}`
}

/**
 * 处理单文件上传
 * @param file MultipartFile对象
 * @param options 上传选项
 * @returns 上传结果
 */
export async function handleUpload(
  file: MultipartFile,
  options?: {
    baseUrl?: string
    postId?: string
  }
): Promise<{
  success: boolean
  data?: UploadedImage
  error?: string
}> {
  try {
    // 获取上传配置
    const config = await getUploadConfig()

    const { filename, mimetype } = file

    // 验证文件类型
    if (!validateFileType(mimetype, config.allowedTypes)) {
      return {
        success: false,
        error: `不支持的文件类型: ${mimetype}。仅支持: ${config.allowedTypes.join(', ')}`
      }
    }

    // 生成安全文件名
    const ext = getFileExtension(filename)
    const newFilename = generateSecureFileName(ext)

    // 保存文件
    const sizeBytes = await saveFile(file, newFilename)

    // 验证文件大小
    if (!validateFileSize(sizeBytes, config.maxFileSizeMB)) {
      // 删除已保存的文件
      await deleteFile(newFilename)
      return {
        success: false,
        error: `文件大小超过限制: ${config.maxFileSizeMB}MB`
      }
    }

    // 构建URL
    const url = buildFileUrl(newFilename, options?.baseUrl)

    // 保存到数据库
    const imageData: CreateImageInput = {
      id: randomUUID(),
      filename: newFilename,
      originalName: sanitizeFilename(filename),
      mimeType: mimetype,
      sizeBytes,
      url,
      postId: options?.postId
    }

    const savedImage = await images.create(imageData)

    return {
      success: true,
      data: savedImage
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '上传失败'
    }
  }
}

/**
 * 获取文件系统上的所有文件
 * @returns 文件名列表
 */
export async function getFilesystemFiles(): Promise<string[]> {
  try {
    const uploadDir = getUploadDir()
    const files = await readdir(uploadDir)
    return files.filter(f => !f.startsWith('.'))
  } catch {
    return []
  }
}

/**
 * 同步文件系统与数据库
 * 1. 将文件系统中有但数据库中没有的文件添加到数据库
 * 2. 删除数据库中有但文件系统中没有的记录
 */
export async function syncFilesystemWithDB(): Promise<{
  added: number
  removed: number
}> {
  const uploadDir = getUploadDir()
  const filesystemFiles = await getFilesystemFiles()
  const dbFilenames = await images.getAllFilenames()

  let added = 0
  let removed = 0

  // 1. 添加文件系统中有但数据库中没有的文件
  for (const filename of filesystemFiles) {
    if (!dbFilenames.includes(filename)) {
      try {
        const filePath = path.join(uploadDir, filename)
        const stats = await stat(filePath)

        // 尝试从文件名推断MIME类型（扩展名已小写化）
        const ext = path.extname(filename).toLowerCase()
        const mimeTypeMap: Record<string, string> = {
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.png': 'image/png',
          '.gif': 'image/gif',
          '.webp': 'image/webp',
          '.svg': 'image/svg+xml',
          '.bmp': 'image/bmp',
          '.tiff': 'image/tiff',
          '.tif': 'image/tiff'
        }
        const mimeType = mimeTypeMap[ext] || 'application/octet-stream'

        const baseUrl = process.env.APP_URL || ''
        const url = buildFileUrl(filename, baseUrl)

        await images.create({
          id: randomUUID(),
          filename,
          originalName: filename,
          mimeType,
          sizeBytes: stats.size,
          url
        })

        added++
      } catch {
        // 忽略同步失败的文件
      }
    }
  }

  // 2. 删除数据库中有但文件系统中没有的记录
  const orphanRecords = await images.getOrphanRecords(filesystemFiles)
  if (orphanRecords.length > 0) {
    const idsToDelete = orphanRecords.map(r => r.id)
    await images.deleteMany(idsToDelete)
    removed = idsToDelete.length
  }

  return { added, removed }
}

/**
 * 获取所有图片（从数据库）
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 分页结果
 */
export async function getImages(
  page?: number,
  pageSize?: number
): Promise<PaginatedResult<UploadedImage>> {
  // 先同步
  await syncFilesystemWithDB()
  // 再查询
  return images.findAll(page, pageSize)
}

/**
 * 删除图片（文件+数据库）
 * @param filename 文件名
 * @returns 是否成功
 */
export async function deleteImage(filename: string): Promise<boolean> {
  if (!isValidFilename(filename)) {
    return false
  }

  // 先删除文件
  await deleteFile(filename)

  // 再删除数据库记录
  return images.deleteByFilename(filename)
}

/**
 * 获取默认图片URL
 * @returns 默认图片URL
 */
export async function getDefaultImageUrl(): Promise<string> {
  const config = await getUploadConfig()
  return config.defaultImageUrl
}
