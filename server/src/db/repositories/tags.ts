import { getClient } from '../index.js'
import type { Tag } from '../../types/index.js'
import { randomUUID } from 'node:crypto'

/**
 * 标签数据访问层
 */

/**
 * 获取所有标签
 * @returns 标签列表
 */
export async function findAll(): Promise<Tag[]> {
  const db = getClient()

  const sql = `
    SELECT
      t.id,
      t.name,
      t.slug,
      t.created_at,
      COUNT(pt.post_id) as post_count
    FROM tags t
    LEFT JOIN post_tags pt ON t.id = pt.tag_id
    LEFT JOIN posts p ON pt.post_id = p.id AND p.status = 'published'
    GROUP BY t.id
    ORDER BY t.name ASC
  `

  const result = await db.execute(sql)

  return result.rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }))
}

/**
 * 根据 slug 获取标签
 * @param slug 标签 slug
 * @returns 标签或 null
 */
export async function findBySlug(slug: string): Promise<Tag | null> {
  const db = getClient()

  const sql = `
    SELECT
      t.id,
      t.name,
      t.slug,
      t.created_at,
      COUNT(pt.post_id) as post_count
    FROM tags t
    LEFT JOIN post_tags pt ON t.id = pt.tag_id
    LEFT JOIN posts p ON pt.post_id = p.id AND p.status = 'published'
    WHERE t.slug = ?
    GROUP BY t.id
  `

  const result = await db.execute({
    sql,
    args: [slug]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }
}

/**
 * 根据 ID 获取标签
 * @param id 标签 ID
 * @returns 标签或 null
 */
export async function findById(id: string): Promise<Tag | null> {
  const db = getClient()

  const sql = `
    SELECT
      t.id,
      t.name,
      t.slug,
      t.created_at,
      COUNT(pt.post_id) as post_count
    FROM tags t
    LEFT JOIN post_tags pt ON t.id = pt.tag_id
    LEFT JOIN posts p ON pt.post_id = p.id AND p.status = 'published'
    WHERE t.id = ?
    GROUP BY t.id
  `

  const result = await db.execute({
    sql,
    args: [id]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }
}

/**
 * 根据多个 ID 获取标签
 * @param ids 标签 ID 数组
 * @returns 标签列表
 */
export async function findByIds(ids: string[]): Promise<Tag[]> {
  if (ids.length === 0) {
    return []
  }

  const db = getClient()

  const placeholders = ids.map(() => '?').join(',')
  const sql = `
    SELECT
      t.id,
      t.name,
      t.slug,
      t.created_at,
      COUNT(pt.post_id) as post_count
    FROM tags t
    LEFT JOIN post_tags pt ON t.id = pt.tag_id
    LEFT JOIN posts p ON pt.post_id = p.id AND p.status = 'published'
    WHERE t.id IN (${placeholders})
    GROUP BY t.id
  `

  const result = await db.execute({
    sql,
    args: ids
  })

  return result.rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }))
}

/**
 * 创建标签
 * @param data 标签数据
 * @returns 创建的标签
 */
export async function create(data: {
  id: string
  name: string
  slug: string
}): Promise<Tag> {
  const db = getClient()

  await db.execute({
    sql: `
      INSERT INTO tags (id, name, slug)
      VALUES (?, ?, ?)
    `,
    args: [data.id, data.name, data.slug]
  })

  const tag = await findById(data.id)
  if (!tag) {
    throw new Error('Failed to create tag')
  }
  return tag
}

/**
 * 更新标签
 * @param id 标签 ID
 * @param data 更新数据
 * @returns 更新后的标签
 */
export async function update(
  id: string,
  data: {
    name?: string
    slug?: string
  }
): Promise<Tag | null> {
  const db = getClient()

  const existing = await findById(id)
  if (!existing) {
    return null
  }

  const updates: string[] = []
  const values: string[] = []

  if (data.name !== undefined) {
    updates.push('name = ?')
    values.push(data.name)
  }
  if (data.slug !== undefined) {
    updates.push('slug = ?')
    values.push(data.slug)
  }

  if (updates.length > 0) {
    await db.execute({
      sql: `UPDATE tags SET ${updates.join(', ')} WHERE id = ?`,
      args: [...values, id]
    })
  }

  return findById(id)
}

/**
 * 删除标签
 * @param id 标签 ID
 * @returns 是否删除成功
 */
export async function remove(id: string): Promise<boolean> {
  const db = getClient()
  const result = await db.execute({
    sql: 'DELETE FROM tags WHERE id = ?',
    args: [id]
  })
  return result.rowsAffected > 0
}

/**
 * 检查 slug 是否已存在
 * @param slug 标签 slug
 * @param excludeId 排除的 ID（用于更新时）
 * @returns 是否存在
 */
export async function slugExists(slug: string, excludeId?: string): Promise<boolean> {
  const db = getClient()

  let sql = 'SELECT 1 FROM tags WHERE slug = ?'
  const args: (string | number)[] = [slug]

  if (excludeId) {
    sql += ' AND id != ?'
    args.push(excludeId)
  }

  const result = await db.execute({ sql, args })
  return result.rows.length > 0
}

/**
 * 根据名称查找或创建标签
 * @param name 标签名称
 * @returns 标签
 */
export async function findOrCreate(name: string): Promise<Tag> {
  const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

  const existing = await findBySlug(slug)
  if (existing) {
    return existing
  }

  const id = randomUUID()
  return create({ id, name, slug })
}

export default {
  findAll,
  findBySlug,
  findById,
  findByIds,
  create,
  update,
  remove,
  slugExists,
  findOrCreate
}
