import { getClient } from '../index.js'
import type { Series, SeriesDetail, CreateSeriesInput, UpdateSeriesInput } from '../../types/index.js'

export async function findAll(): Promise<Series[]> {
  const db = getClient()
  const result = await db.execute(`
    SELECT s.*,
      (SELECT COUNT(*) FROM post_series ps JOIN posts p ON ps.post_id = p.id WHERE ps.series_id = s.id AND p.status = 'published') as post_count
    FROM series s
    ORDER BY s.sort_order ASC, s.created_at DESC
  `)
  return result.rows.map(row => ({
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    description: row.description ? String(row.description) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    sortOrder: Number(row.sort_order),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }))
}

export async function findBySlug(slug: string): Promise<Series | undefined> {
  const db = getClient()
  const result = await db.execute({
    sql: `SELECT s.*,
      (SELECT COUNT(*) FROM post_series ps JOIN posts p ON ps.post_id = p.id WHERE ps.series_id = s.id AND p.status = 'published') as post_count
      FROM series s WHERE s.slug = ?`,
    args: [slug]
  })
  if (result.rows.length === 0) return undefined
  const row = result.rows[0]
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    description: row.description ? String(row.description) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    sortOrder: Number(row.sort_order),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

export async function findById(id: string): Promise<Series | undefined> {
  const db = getClient()
  const result = await db.execute({
    sql: `SELECT s.*,
      (SELECT COUNT(*) FROM post_series ps JOIN posts p ON ps.post_id = p.id WHERE ps.series_id = s.id AND p.status = 'published') as post_count
      FROM series s WHERE s.id = ?`,
    args: [id]
  })
  if (result.rows.length === 0) return undefined
  const row = result.rows[0]
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    description: row.description ? String(row.description) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    sortOrder: Number(row.sort_order),
    postCount: Number(row.post_count),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

export async function findPostsBySeriesId(seriesId: string): Promise<SeriesDetail['posts']> {
  const db = getClient()
  const result = await db.execute({
    sql: `SELECT p.id, p.title, p.slug, p.excerpt, p.cover_image, p.view_count, p.like_count,
      p.created_at, p.published_at,
      c.id as cat_id, c.name as cat_name, c.slug as cat_slug,
      u.id as author_id, u.display_name as author_name, u.avatar as author_avatar
    FROM posts p
    JOIN post_series ps ON p.id = ps.post_id
    LEFT JOIN categories c ON p.category_id = c.id
    JOIN users u ON p.author_id = u.id
    WHERE ps.series_id = ? AND p.status = 'published'
    ORDER BY ps.sort_order ASC, p.published_at ASC`,
    args: [seriesId]
  })
  return result.rows.map(row => ({
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    category: row.cat_id ? { id: String(row.cat_id), name: String(row.cat_name), slug: String(row.cat_slug) } : undefined,
    author: { id: String(row.author_id), name: String(row.author_name), avatar: row.author_avatar ? String(row.author_avatar) : undefined }
  }))
}

export async function slugExists(slug: string): Promise<boolean> {
  const db = getClient()
  const result = await db.execute({
    sql: 'SELECT 1 FROM series WHERE slug = ?',
    args: [slug]
  })
  return result.rows.length > 0
}

export async function create(input: CreateSeriesInput): Promise<Series> {
  const db = getClient()
  await db.execute({
    sql: `INSERT INTO series (id, title, slug, description, cover_image, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)`,
    args: [input.id, input.title, input.slug, input.description || null, input.coverImage || null, input.sortOrder ?? 0]
  })
  return (await findById(input.id))!
}

export async function update(id: string, input: UpdateSeriesInput): Promise<Series | undefined> {
  const db = getClient()
  const existing = await findById(id)
  if (!existing) return undefined

  const sets: string[] = []
  const args: (string | number | null)[] = []

  if (input.title !== undefined) { sets.push('title = ?'); args.push(input.title) }
  if (input.slug !== undefined) { sets.push('slug = ?'); args.push(input.slug) }
  if (input.description !== undefined) { sets.push('description = ?'); args.push(input.description) }
  if (input.coverImage !== undefined) { sets.push('cover_image = ?'); args.push(input.coverImage) }
  if (input.sortOrder !== undefined) { sets.push('sort_order = ?'); args.push(input.sortOrder) }

  if (sets.length > 0) {
    sets.push("updated_at = datetime('now', 'localtime')")
    args.push(id)
    await db.execute({
      sql: `UPDATE series SET ${sets.join(', ')} WHERE id = ?`,
      args
    })
  }

  // 更新文章关联
  if (input.postIds !== undefined) {
    await db.execute({ sql: 'DELETE FROM post_series WHERE series_id = ?', args: [id] })
    for (let i = 0; i < input.postIds.length; i++) {
      await db.execute({
        sql: 'INSERT INTO post_series (post_id, series_id, sort_order) VALUES (?, ?, ?)',
        args: [input.postIds[i], id, i]
      })
    }
  }

  return await findById(id)
}

export async function remove(id: string): Promise<boolean> {
  const db = getClient()
  await db.execute({ sql: 'DELETE FROM post_series WHERE series_id = ?', args: [id] })
  const result = await db.execute({ sql: 'DELETE FROM series WHERE id = ?', args: [id] })
  return result.rowsAffected > 0
}
