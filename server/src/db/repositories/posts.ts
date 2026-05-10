import { getClient } from '../index.js'
import type { Post, PostListItem, PaginatedResult } from '../../types/index.js'

/**
 * 文章数据访问层
 */

/**
 * 获取文章列表
 * @param page 页码
 * @param pageSize 每页数量
 * @param options 筛选选项
 * @returns 分页结果
 */
export async function findAll(
  page: number = 1,
  pageSize: number = 10,
  options?: {
    category?: string
    tag?: string
    status?: 'draft' | 'published' | 'archived'
    featured?: boolean
  }
): Promise<PaginatedResult<PostListItem>> {
  const db = getClient()
  const offset = (page - 1) * pageSize

  let whereClause = 'WHERE 1=1'
  const params: (string | number)[] = []

  if (options?.status) {
    whereClause += ' AND p.status = ?'
    params.push(options.status)
  } else {
    whereClause += " AND p.status = 'published'"
  }

  if (options?.category) {
    whereClause += ' AND c.slug = ?'
    params.push(options.category)
  }

  if (options?.tag) {
    whereClause += ' AND t.slug = ?'
    params.push(options.tag)
  }

  // 获取总数
  const countSql = `
    SELECT COUNT(DISTINCT p.id) as total
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN post_tags pt ON p.id = pt.post_id
    LEFT JOIN tags t ON pt.tag_id = t.id
    ${whereClause}
  `
  const countResult = await db.execute({
    sql: countSql,
    args: params
  })
  const total = Number(countResult.rows[0]?.total || 0)

  // 获取文章列表
  const sql = `
    SELECT
      p.id,
      p.title,
      p.slug,
      p.excerpt,
      p.cover_image,
      p.view_count,
      p.like_count,
      p.created_at,
      p.published_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      u.id as author_id,
      u.display_name as author_name,
      u.avatar as author_avatar
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN post_tags pt ON p.id = pt.post_id
    LEFT JOIN tags t ON pt.tag_id = t.id
    LEFT JOIN users u ON p.author_id = u.id
    ${whereClause}
    GROUP BY p.id
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `

  const result = await db.execute({
    sql,
    args: [...params, pageSize, offset]
  })

  const posts: PostListItem[] = result.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    category: row.category_id
      ? {
          id: String(row.category_id),
          name: String(row.category_name),
          slug: String(row.category_slug)
        }
      : undefined,
    author: {
      id: String(row.author_id),
      name: String(row.author_name || 'Anonymous'),
      avatar: row.author_avatar ? String(row.author_avatar) : undefined
    }
  }))

  return {
    data: posts,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      hasNext: page * pageSize < total,
      hasPrev: page > 1
    }
  }
}

/**
 * 根据 slug 获取文章详情
 * @param slug 文章 slug
 * @returns 文章详情或 null
 */
export async function findBySlug(slug: string): Promise<Post | null> {
  const db = getClient()

  const sql = `
    SELECT
      p.id,
      p.title,
      p.slug,
      p.excerpt,
      p.content,
      p.cover_image,
      p.status,
      p.view_count,
      p.like_count,
      p.created_at,
      p.updated_at,
      p.published_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      c.description as category_description,
      u.id as author_id,
      u.display_name as author_name,
      u.avatar as author_avatar,
      u.bio as author_bio
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE p.slug = ?
  `

  const result = await db.execute({
    sql,
    args: [slug]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]

  // 获取文章标签
  const tagsSql = `
    SELECT t.id, t.name, t.slug
    FROM tags t
    INNER JOIN post_tags pt ON t.id = pt.tag_id
    WHERE pt.post_id = ?
  `
  const tagsResult = await db.execute({
    sql: tagsSql,
    args: [String(row.id)]
  })

  const tags = tagsResult.rows.map((tag) => ({
    id: String(tag.id),
    name: String(tag.name),
    slug: String(tag.slug)
  }))

  // 获取文章所属系列
  const seriesSql = 'SELECT s.id, s.title, s.slug FROM series s INNER JOIN post_series ps ON s.id = ps.series_id WHERE ps.post_id = ? ORDER BY ps.sort_order ASC'
  const seriesResult = await db.execute({ sql: seriesSql, args: [String(row.id)] })
  const series = seriesResult.rows.length > 0 ? {
    id: String(seriesResult.rows[0].id),
    title: String(seriesResult.rows[0].title),
    slug: String(seriesResult.rows[0].slug)
  } : undefined

  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    content: String(row.content),
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    status: row.status as 'draft' | 'published' | 'archived',
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    series,
    category: row.category_id
      ? {
          id: String(row.category_id),
          name: String(row.category_name),
          slug: String(row.category_slug),
          description: row.category_description ? String(row.category_description) : undefined,
          postCount: 0 // 会在后续计算
        }
      : undefined,
    author: {
      id: String(row.author_id),
      name: String(row.author_name || 'Anonymous'),
      avatar: row.author_avatar ? String(row.author_avatar) : undefined,
      bio: row.author_bio ? String(row.author_bio) : undefined,
      email: '' // 敏感信息不返回
    },
    tags
  }
}

/**
 * 根据 ID 获取文章
 * @param id 文章 ID
 * @returns 文章或 null
 */
export async function findById(id: string): Promise<Post | null> {
  const db = getClient()

  const sql = `
    SELECT
      p.id,
      p.title,
      p.slug,
      p.excerpt,
      p.content,
      p.cover_image,
      p.status,
      p.view_count,
      p.like_count,
      p.created_at,
      p.updated_at,
      p.published_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      c.description as category_description,
      u.id as author_id,
      u.display_name as author_name,
      u.avatar as author_avatar,
      u.bio as author_bio
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE p.id = ?
  `

  const result = await db.execute({
    sql,
    args: [id]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]

  // 获取文章标签
  const tagsSql = `
    SELECT t.id, t.name, t.slug
    FROM tags t
    INNER JOIN post_tags pt ON t.id = pt.tag_id
    WHERE pt.post_id = ?
  `
  const tagsResult = await db.execute({
    sql: tagsSql,
    args: [id]
  })

  const tags = tagsResult.rows.map((tag) => ({
    id: String(tag.id),
    name: String(tag.name),
    slug: String(tag.slug)
  }))

  // 获取文章所属系列
  const seriesSql = `
    SELECT s.id, s.title, s.slug
    FROM series s
    INNER JOIN post_series ps ON s.id = ps.series_id
    WHERE ps.post_id = ?
    ORDER BY ps.sort_order ASC
  `
  const seriesResult = await db.execute({ sql: seriesSql, args: [id] })
  const series = seriesResult.rows.length > 0 ? {
    id: String(seriesResult.rows[0].id),
    title: String(seriesResult.rows[0].title),
    slug: String(seriesResult.rows[0].slug)
  } : undefined

  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    content: String(row.content),
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    status: row.status as 'draft' | 'published' | 'archived',
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    series,
    category: row.category_id
      ? {
          id: String(row.category_id),
          name: String(row.category_name),
          slug: String(row.category_slug),
          description: row.category_description ? String(row.category_description) : undefined,
          postCount: 0
        }
      : undefined,
    author: {
      id: String(row.author_id),
      name: String(row.author_name || 'Anonymous'),
      avatar: row.author_avatar ? String(row.author_avatar) : undefined,
      bio: row.author_bio ? String(row.author_bio) : undefined,
      email: ''
    },
    tags
  }
}

/**
 * 增加文章浏览量
 * @param id 文章 ID
 */
export async function incrementViewCount(id: string): Promise<void> {
  const db = getClient()
  await db.execute({
    sql: 'UPDATE posts SET view_count = view_count + 1 WHERE id = ?',
    args: [id]
  })
}

/**
 * 创建文章
 * @param data 文章数据
 * @returns 创建的文章
 */
export async function create(data: {
  id: string
  title: string
  slug: string
  excerpt?: string
  content: string
  coverImage?: string
  authorId: string
  categoryId?: string
  status?: 'draft' | 'published' | 'archived'
  tagIds?: string[]
}): Promise<Post> {
  const db = getClient()

  const now = new Date().toISOString()
  const publishedAt = data.status === 'published' ? now : null

  await db.execute({
    sql: `
      INSERT INTO posts (id, title, slug, excerpt, content, cover_image, author_id, category_id, status, published_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      data.id,
      data.title,
      data.slug,
      data.excerpt || null,
      data.content,
      data.coverImage || null,
      data.authorId,
      data.categoryId || null,
      data.status || 'draft',
      publishedAt,
      now,
      now
    ]
  })

  // 插入标签关联
  if (data.tagIds && data.tagIds.length > 0) {
    for (const tagId of data.tagIds) {
      await db.execute({
        sql: 'INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)',
        args: [data.id, tagId]
      })
    }
  }

  const post = await findById(data.id)
  if (!post) {
    throw new Error('Failed to create post')
  }
  return post
}

/**
 * 更新文章
 * @param id 文章 ID
 * @param data 更新数据
 * @returns 更新后的文章
 */
export async function update(
  id: string,
  data: {
    title?: string
    slug?: string
    excerpt?: string
    content?: string
    coverImage?: string
    categoryId?: string
    status?: 'draft' | 'published' | 'archived'
    tagIds?: string[]
  }
): Promise<Post | null> {
  const db = getClient()

  const existing = await findById(id)
  if (!existing) {
    return null
  }

  const updates: string[] = []
  const values: (string | null)[] = []

  if (data.title !== undefined) {
    updates.push('title = ?')
    values.push(data.title)
  }
  if (data.slug !== undefined) {
    updates.push('slug = ?')
    values.push(data.slug)
  }
  if (data.excerpt !== undefined) {
    updates.push('excerpt = ?')
    values.push(data.excerpt || null)
  }
  if (data.content !== undefined) {
    updates.push('content = ?')
    values.push(data.content)
  }
  if (data.coverImage !== undefined) {
    updates.push('cover_image = ?')
    values.push(data.coverImage || null)
  }
  if (data.categoryId !== undefined) {
    updates.push('category_id = ?')
    values.push(data.categoryId || null)
  }
  if (data.status !== undefined) {
    updates.push('status = ?')
    values.push(data.status)
    if (data.status === 'published' && existing.status !== 'published') {
      updates.push("published_at = datetime('now', 'localtime')")
    }
  }

  updates.push("updated_at = datetime('now', 'localtime')")

  if (updates.length > 0) {
    await db.execute({
      sql: `UPDATE posts SET ${updates.join(', ')} WHERE id = ?`,
      args: [...values, id]
    })
  }

  // 更新标签关联
  if (data.tagIds !== undefined) {
    await db.execute({
      sql: 'DELETE FROM post_tags WHERE post_id = ?',
      args: [id]
    })

    for (const tagId of data.tagIds) {
      await db.execute({
        sql: 'INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)',
        args: [id, tagId]
      })
    }
  }

  return findById(id)
}

/**
 * 删除文章
 * @param id 文章 ID
 * @returns 是否删除成功
 */
export async function remove(id: string): Promise<boolean> {
  const db = getClient()
  const result = await db.execute({
    sql: 'DELETE FROM posts WHERE id = ?',
    args: [id]
  })
  return result.rowsAffected > 0
}

/**
 * 获取推荐文章（按浏览量排序）
 * @param limit 数量限制
 * @returns 文章列表
 */
export async function findFeatured(limit: number = 5): Promise<PostListItem[]> {
  const db = getClient()

  const sql = `
    SELECT
      p.id,
      p.title,
      p.slug,
      p.excerpt,
      p.cover_image,
      p.view_count,
      p.like_count,
      p.created_at,
      p.published_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      u.id as author_id,
      u.display_name as author_name,
      u.avatar as author_avatar
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE p.status = 'published'
    ORDER BY p.view_count DESC, p.created_at DESC
    LIMIT ?
  `

  const result = await db.execute({
    sql,
    args: [limit]
  })

  return result.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    category: row.category_id
      ? {
          id: String(row.category_id),
          name: String(row.category_name),
          slug: String(row.category_slug)
        }
      : undefined,
    author: {
      id: String(row.author_id),
      name: String(row.author_name || 'Anonymous'),
      avatar: row.author_avatar ? String(row.author_avatar) : undefined
    }
  }))
}

/**
 * 搜索文章
 * @param query 搜索关键词
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 分页结果
 */
export async function search(
  query: string,
  page: number = 1,
  pageSize: number = 10
): Promise<PaginatedResult<PostListItem>> {
  const db = getClient()
  const offset = (page - 1) * pageSize
  const searchPattern = `%${query}%`

  // 获取总数
  const countSql = `
    SELECT COUNT(*) as total
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.status = 'published'
    AND (p.title LIKE ? OR p.excerpt LIKE ? OR p.content LIKE ?)
  `
  const countResult = await db.execute({
    sql: countSql,
    args: [searchPattern, searchPattern, searchPattern]
  })
  const total = Number(countResult.rows[0]?.total || 0)

  // 获取搜索结果
  const sql = `
    SELECT
      p.id,
      p.title,
      p.slug,
      p.excerpt,
      p.cover_image,
      p.view_count,
      p.like_count,
      p.created_at,
      p.published_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      u.id as author_id,
      u.display_name as author_name,
      u.avatar as author_avatar
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE p.status = 'published'
    AND (p.title LIKE ? OR p.excerpt LIKE ? OR p.content LIKE ?)
    ORDER BY
      CASE WHEN p.title LIKE ? THEN 1 ELSE 2 END,
      p.created_at DESC
    LIMIT ? OFFSET ?
  `

  const result = await db.execute({
    sql,
    args: [searchPattern, searchPattern, searchPattern, searchPattern, pageSize, offset]
  })

  const posts: PostListItem[] = result.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    category: row.category_id
      ? {
          id: String(row.category_id),
          name: String(row.category_name),
          slug: String(row.category_slug)
        }
      : undefined,
    author: {
      id: String(row.author_id),
      name: String(row.author_name || 'Anonymous'),
      avatar: row.author_avatar ? String(row.author_avatar) : undefined
    }
  }))

  return {
    data: posts,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      hasNext: page * pageSize < total,
      hasPrev: page > 1
    }
  }
}

/**
 * 增加文章点赞数
 * @param id 文章 ID
 */
export async function incrementLikeCount(id: string): Promise<void> {
  const db = getClient()
  await db.execute({
    sql: 'UPDATE posts SET like_count = like_count + 1 WHERE id = ?',
    args: [id]
  })
}

/**
 * 获取相关文章推荐
 * @param postId 当前文章ID
 * @param limit 数量限制
 * @returns 相关文章列表
 */
export async function findRelated(
  postId: string,
  limit: number = 5
): Promise<PostListItem[]> {
  const db = getClient()

  // 获取当前文章的分类和标签
  const currentPost = await findById(postId)
  if (!currentPost) {
    return []
  }

  const categoryId = currentPost.category?.id
  const tagIds = currentPost.tags?.map(t => t.id) || []

  // 构建查询：优先推荐同分类、同标签的文章
  let sql = `
    SELECT
      p.id,
      p.title,
      p.slug,
      p.excerpt,
      p.cover_image,
      p.view_count,
      p.like_count,
      p.created_at,
      p.published_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      u.id as author_id,
      u.display_name as author_name,
      u.avatar as author_avatar,
      CASE
        WHEN p.category_id = ? THEN 3
        WHEN EXISTS (
          SELECT 1 FROM post_tags pt2
          WHERE pt2.post_id = p.id AND pt2.tag_id IN (${tagIds.length > 0 ? tagIds.map(() => '?').join(',') : 'NULL'})
        ) THEN 2
        ELSE 1
      END as relevance_score
    FROM posts p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON p.author_id = u.id
    WHERE p.status = 'published'
    AND p.id != ?
  `

  const params: (string | null)[] = [categoryId || null]
  if (tagIds.length > 0) {
    params.push(...tagIds)
  }
  params.push(postId)

  sql += `
    ORDER BY relevance_score DESC, p.view_count DESC, p.created_at DESC
    LIMIT ?
  `
  params.push(String(limit))

  const result = await db.execute({ sql, args: params })

  return result.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    excerpt: row.excerpt ? String(row.excerpt) : undefined,
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    viewCount: Number(row.view_count),
    likeCount: Number(row.like_count),
    createdAt: String(row.created_at),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    category: row.category_id
      ? {
          id: String(row.category_id),
          name: String(row.category_name),
          slug: String(row.category_slug)
        }
      : undefined,
    author: {
      id: String(row.author_id),
      name: String(row.author_name || 'Anonymous'),
      avatar: row.author_avatar ? String(row.author_avatar) : undefined
    }
  }))
}

export default {
  findAll,
  findBySlug,
  findById,
  incrementViewCount,
  incrementLikeCount,
  create,
  update,
  remove,
  findFeatured,
  search,
  findRelated
}
