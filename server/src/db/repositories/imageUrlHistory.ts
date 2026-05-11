/**
 * 图片URL历史记录数据访问层
 * @module server/db/repositories/imageUrlHistory
 */
import { randomUUID } from 'node:crypto'
import { getClient } from '../index.js'

/**
 * 图片URL历史记录数据库实体
 */
export interface ImageUrlHistoryRecord {
  id: string
  image_url: string
  proxy_url: string | null
  is_proxy: number
  final_url: string
  created_at: string
}

/**
 * 图片URL历史记录DTO
 */
export interface ImageUrlHistoryDTO {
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
 * 按创建时间倒序排列
 * @returns 历史记录列表
 */
export async function getImageUrlHistory(): Promise<ImageUrlHistoryDTO[]> {
  const db = getClient()
  const result = await db.execute({
    sql: 'SELECT * FROM image_url_history ORDER BY created_at DESC'
  })
  return result.rows.map(row => rowToDTO(row as unknown as ImageUrlHistoryRecord))
}

/**
 * 根据final_url获取历史记录
 * 用于检查是否已存在相同配置
 * @param finalUrl - 最终URL
 * @returns 历史记录或null
 */
export async function getImageUrlHistoryByFinalUrl(
  finalUrl: string
): Promise<ImageUrlHistoryDTO | null> {
  const db = getClient()
  const result = await db.execute({
    sql: 'SELECT * FROM image_url_history WHERE final_url = ?',
    args: [finalUrl]
  })
  const record = result.rows[0] as unknown as ImageUrlHistoryRecord | undefined
  return record ? rowToDTO(record) : null
}

/**
 * 根据ID获取历史记录
 * @param id - 记录ID
 * @returns 历史记录或null
 */
export async function getImageUrlHistoryById(id: string): Promise<ImageUrlHistoryDTO | null> {
  const db = getClient()
  const result = await db.execute({
    sql: 'SELECT * FROM image_url_history WHERE id = ?',
    args: [id]
  })
  const record = result.rows[0] as unknown as ImageUrlHistoryRecord | undefined
  return record ? rowToDTO(record) : null
}

/**
 * 创建图片URL历史记录
 * 如果相同final_url已存在，则更新创建时间（置顶）
 * @param input - 创建输入
 * @returns 创建的记录
 */
export async function createImageUrlHistory(
  input: CreateImageUrlHistoryInput
): Promise<ImageUrlHistoryDTO> {
  const db = getClient()

  // 检查是否已存在相同的final_url
  const existing = await getImageUrlHistoryByFinalUrl(input.finalUrl)

  if (existing) {
    // 已存在，更新创建时间（置顶）
    await db.execute({
      sql: "UPDATE image_url_history SET created_at = datetime('now', 'localtime') WHERE id = ?",
      args: [existing.id]
    })
    return {
      ...existing,
      createdAt: new Date().toISOString()
    }
  }

  // 不存在，创建新记录
  const id = randomUUID()
  await db.execute({
    sql: `INSERT INTO image_url_history (id, image_url, proxy_url, is_proxy, final_url)
     VALUES (?, ?, ?, ?, ?)`,
    args: [id, input.imageUrl, input.proxyUrl, input.isProxy ? 1 : 0, input.finalUrl]
  })

  const result = await db.execute({
    sql: 'SELECT * FROM image_url_history WHERE id = ?',
    args: [id]
  })

  const record = result.rows[0] as unknown as ImageUrlHistoryRecord | undefined

  if (!record) {
    throw new Error('创建图片URL历史记录失败')
  }

  return rowToDTO(record)
}

/**
 * 删除图片URL历史记录
 * @param id - 记录ID
 */
export async function deleteImageUrlHistory(id: string): Promise<void> {
  const db = getClient()
  await db.execute({
    sql: 'DELETE FROM image_url_history WHERE id = ?',
    args: [id]
  })
}

/**
 * 清空所有图片URL历史记录
 */
export async function clearImageUrlHistory(): Promise<void> {
  const db = getClient()
  await db.execute({
    sql: 'DELETE FROM image_url_history'
  })
}

/**
 * 将数据库记录转换为DTO
 * @param record - 数据库记录
 * @returns DTO对象
 */
function rowToDTO(record: ImageUrlHistoryRecord): ImageUrlHistoryDTO {
  return {
    id: record.id,
    imageUrl: record.image_url,
    proxyUrl: record.proxy_url,
    isProxy: record.is_proxy === 1,
    finalUrl: record.final_url,
    createdAt: record.created_at
  }
}
