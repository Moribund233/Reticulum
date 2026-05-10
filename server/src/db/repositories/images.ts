import { getClient } from '../index.js'
import type { UploadedImage, CreateImageInput, PaginatedResult } from '../../types/index.js'

/**
 * 图片数据访问层
 */

/**
 * 创建图片记录
 * @param data 图片数据
 * @returns 创建的图片记录
 */
export async function create(data: CreateImageInput): Promise<UploadedImage> {
  const db = getClient()

  await db.execute({
    sql: `
      INSERT INTO uploaded_images (id, filename, original_name, mime_type, size_bytes, url, post_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'), datetime('now', 'localtime'))
    `,
    args: [data.id, data.filename, data.originalName, data.mimeType, data.sizeBytes, data.url, data.postId || null]
  })

  const result = await db.execute({
    sql: 'SELECT * FROM uploaded_images WHERE id = ?',
    args: [data.id]
  })

  return rowToImage(result.rows[0])
}

/**
 * 获取所有图片列表
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 分页结果
 */
export async function findAll(
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedResult<UploadedImage>> {
  const db = getClient()
  const offset = (page - 1) * pageSize

  // 获取总数
  const countResult = await db.execute({
    sql: 'SELECT COUNT(*) as total FROM uploaded_images'
  })
  const total = Number(countResult.rows[0]?.total || 0)

  // 获取图片列表
  const result = await db.execute({
    sql: `
      SELECT * FROM uploaded_images
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [pageSize, offset]
  })

  const data = result.rows.map(rowToImage)
  const totalPages = Math.ceil(total / pageSize)

  return {
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  }
}

/**
 * 根据ID获取图片
 * @param id 图片ID
 * @returns 图片记录或null
 */
export async function findById(id: string): Promise<UploadedImage | null> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT * FROM uploaded_images WHERE id = ?',
    args: [id]
  })

  if (result.rows.length === 0) {
    return null
  }

  return rowToImage(result.rows[0])
}

/**
 * 根据文件名获取图片
 * @param filename 文件名
 * @returns 图片记录或null
 */
export async function findByFilename(filename: string): Promise<UploadedImage | null> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT * FROM uploaded_images WHERE filename = ?',
    args: [filename]
  })

  if (result.rows.length === 0) {
    return null
  }

  return rowToImage(result.rows[0])
}

/**
 * 根据ID删除图片
 * @param id 图片ID
 * @returns 是否删除成功
 */
export async function deleteById(id: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'DELETE FROM uploaded_images WHERE id = ?',
    args: [id]
  })

  return result.rowsAffected > 0
}

/**
 * 根据文件名删除图片
 * @param filename 文件名
 * @returns 是否删除成功
 */
export async function deleteByFilename(filename: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'DELETE FROM uploaded_images WHERE filename = ?',
    args: [filename]
  })

  return result.rowsAffected > 0
}

/**
 * 检查文件名是否已存在
 * @param filename 文件名
 * @returns 是否存在
 */
export async function filenameExists(filename: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT COUNT(*) as count FROM uploaded_images WHERE filename = ?',
    args: [filename]
  })

  return Number(result.rows[0]?.count || 0) > 0
}

/**
 * 获取所有文件名列表
 * @returns 文件名数组
 */
export async function getAllFilenames(): Promise<string[]> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT filename FROM uploaded_images'
  })

  return result.rows.map(row => String(row.filename))
}

/**
 * 获取孤立记录（数据库中存在但文件系统中不存在的记录）
 * @param existingFilenames 文件系统中存在的文件名列表
 * @returns 孤立记录列表
 */
export async function getOrphanRecords(existingFilenames: string[]): Promise<UploadedImage[]> {
  const db = getClient()

  if (existingFilenames.length === 0) {
    // 如果文件系统为空，所有数据库记录都是孤立的
    const result = await db.execute({
      sql: 'SELECT * FROM uploaded_images'
    })
    return result.rows.map(rowToImage)
  }

  // 构建IN子句的参数
  const placeholders = existingFilenames.map(() => '?').join(',')
  const result = await db.execute({
    sql: `SELECT * FROM uploaded_images WHERE filename NOT IN (${placeholders})`,
    args: existingFilenames
  })

  return result.rows.map(rowToImage)
}

/**
 * 删除多条记录
 * @param ids 图片ID数组
 * @returns 删除的记录数
 */
export async function deleteMany(ids: string[]): Promise<number> {
  const db = getClient()

  if (ids.length === 0) {
    return 0
  }

  const placeholders = ids.map(() => '?').join(',')
  const result = await db.execute({
    sql: `DELETE FROM uploaded_images WHERE id IN (${placeholders})`,
    args: ids
  })

  return result.rowsAffected
}

/**
 * 将数据库行转换为图片对象
 * @param row 数据库行
 * @returns 图片对象
 */
function rowToImage(row: unknown): UploadedImage {
  const r = row as Record<string, unknown>
  return {
    id: String(r.id),
    filename: String(r.filename),
    originalName: String(r.original_name),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes),
    url: String(r.url),
    postId: r.post_id ? String(r.post_id) : undefined,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at)
  }
}

/**
 * 更新图片的 post_id
 * @param imageId 图片ID
 * @param postId 文章ID
 * @returns 是否更新成功
 */
export async function updatePostId(imageId: string, postId: string | null): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'UPDATE uploaded_images SET post_id = ?, updated_at = datetime("now", "localtime") WHERE id = ?',
    args: [postId, imageId]
  })

  return result.rowsAffected > 0
}

/**
 * 根据文章ID获取图片列表
 * @param postId 文章ID
 * @returns 图片列表
 */
export async function findByPostId(postId: string): Promise<UploadedImage[]> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT * FROM uploaded_images WHERE post_id = ? ORDER BY created_at DESC',
    args: [postId]
  })

  return result.rows.map(rowToImage)
}

/**
 * 获取未关联文章的图片列表（孤儿图片）
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 分页结果
 */
export async function findOrphans(
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedResult<UploadedImage>> {
  const db = getClient()
  const offset = (page - 1) * pageSize

  // 获取总数
  const countResult = await db.execute({
    sql: 'SELECT COUNT(*) as total FROM uploaded_images WHERE post_id IS NULL'
  })
  const total = Number(countResult.rows[0]?.total || 0)

  // 获取孤儿图片列表
  const result = await db.execute({
    sql: `
      SELECT * FROM uploaded_images
      WHERE post_id IS NULL
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [pageSize, offset]
  })

  const data = result.rows.map(rowToImage)
  const totalPages = Math.ceil(total / pageSize)

  return {
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  }
}
