import { getClient } from '../index.js'
import type { Category } from '../../types/index.js'

/**
 * 分类数据访问层
 */

/**
 * 获取所有分类
 * @returns 分类列表
 */
export async function findAll(): Promise<Category[]> {
  const db = getClient()

  const sql = `
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.created_at,
      COUNT(p.id) as post_count
    FROM categories c
    LEFT JOIN posts p ON c.id = p.category_id AND p.status = 'published'
    GROUP BY c.id
    ORDER BY c.name ASC
  `

  const result = await db.execute(sql)

  return result.rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: row.description ? String(row.description) : undefined,
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }))
}

/**
 * 根据 slug 获取分类
 * @param slug 分类 slug
 * @returns 分类或 null
 */
export async function findBySlug(slug: string): Promise<Category | null> {
  const db = getClient()

  const sql = `
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.created_at,
      COUNT(p.id) as post_count
    FROM categories c
    LEFT JOIN posts p ON c.id = p.category_id AND p.status = 'published'
    WHERE c.slug = ?
    GROUP BY c.id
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
    description: row.description ? String(row.description) : undefined,
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }
}

/**
 * 根据 ID 获取分类
 * @param id 分类 ID
 * @returns 分类或 null
 */
export async function findById(id: string): Promise<Category | null> {
  const db = getClient()

  const sql = `
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.created_at,
      COUNT(p.id) as post_count
    FROM categories c
    LEFT JOIN posts p ON c.id = p.category_id AND p.status = 'published'
    WHERE c.id = ?
    GROUP BY c.id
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
    description: row.description ? String(row.description) : undefined,
    postCount: Number(row.post_count),
    createdAt: String(row.created_at)
  }
}

/**
 * 创建分类
 * @param data 分类数据
 * @returns 创建的分类
 */
export async function create(data: {
  id: string
  name: string
  slug: string
  description?: string
}): Promise<Category> {
  const db = getClient()

  await db.execute({
    sql: `
      INSERT INTO categories (id, name, slug, description)
      VALUES (?, ?, ?, ?)
    `,
    args: [data.id, data.name, data.slug, data.description || null]
  })

  const category = await findById(data.id)
  if (!category) {
    throw new Error('Failed to create category')
  }
  return category
}

/**
 * 更新分类
 * @param id 分类 ID
 * @param data 更新数据
 * @returns 更新后的分类
 */
export async function update(
  id: string,
  data: {
    name?: string
    slug?: string
    description?: string
  }
): Promise<Category | null> {
  const db = getClient()

  const existing = await findById(id)
  if (!existing) {
    return null
  }

  const updates: string[] = []
  const values: (string | null)[] = []

  if (data.name !== undefined) {
    updates.push('name = ?')
    values.push(data.name)
  }
  if (data.slug !== undefined) {
    updates.push('slug = ?')
    values.push(data.slug)
  }
  if (data.description !== undefined) {
    updates.push('description = ?')
    values.push(data.description || null)
  }

  if (updates.length > 0) {
    await db.execute({
      sql: `UPDATE categories SET ${updates.join(', ')} WHERE id = ?`,
      args: [...values, id]
    })
  }

  return findById(id)
}

/**
 * 删除分类
 * @param id 分类 ID
 * @returns 是否删除成功
 */
export async function remove(id: string): Promise<boolean> {
  const db = getClient()
  const result = await db.execute({
    sql: 'DELETE FROM categories WHERE id = ?',
    args: [id]
  })
  return result.rowsAffected > 0
}

/**
 * 检查 slug 是否已存在
 * @param slug 分类 slug
 * @param excludeId 排除的 ID（用于更新时）
 * @returns 是否存在
 */
export async function slugExists(slug: string, excludeId?: string): Promise<boolean> {
  const db = getClient()

  let sql = 'SELECT 1 FROM categories WHERE slug = ?'
  const args: (string | number)[] = [slug]

  if (excludeId) {
    sql += ' AND id != ?'
    args.push(excludeId)
  }

  const result = await db.execute({ sql, args })
  return result.rows.length > 0
}

export default {
  findAll,
  findBySlug,
  findById,
  create,
  update,
  remove,
  slugExists
}
