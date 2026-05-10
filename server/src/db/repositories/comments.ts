import { randomUUID } from 'node:crypto'
import { getClient } from '../index.js'
import type { Comment, CreateCommentInput } from '../../types/index.js'

/**
 * 创建评论
 * @param input - 评论输入数据
 * @returns 创建成功的评论
 */
export async function create(input: CreateCommentInput): Promise<Comment> {
  const db = getClient()
  const id = randomUUID()

  await db.execute({
    sql: `
      INSERT INTO comments (
        id, post_id, parent_id, author_name, author_email,
        author_website, content, is_approved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
    `,
    args: [
      id,
      input.postId,
      input.parentId || null,
      input.authorName,
      input.authorEmail,
      input.authorWebsite || null,
      input.content,
      input.isApproved !== undefined ? (input.isApproved ? 1 : 0) : 0
    ]
  })

  const comment = await findById(id)
  if (!comment) {
    throw new Error('Failed to create comment')
  }

  return comment
}

/**
 * 根据 ID 查找评论
 * @param id - 评论 ID
 * @returns 评论或 null
 */
export async function findById(id: string): Promise<Comment | null> {
  const db = getClient()

  const result = await db.execute({
    sql: `
      SELECT
        c.id,
        c.post_id,
        c.parent_id,
        c.author_name,
        c.author_email,
        c.author_website,
        c.content,
        c.is_approved,
        c.created_at,
        p.title as post_title,
        p.slug as post_slug
      FROM comments c
      LEFT JOIN posts p ON c.post_id = p.id
      WHERE c.id = ?
    `,
    args: [id]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return mapRowToComment(row)
}

/**
 * 获取文章评论列表
 * @param postId - 文章 ID
 * @param options - 查询选项
 * @returns 评论列表
 */
export async function findByPostId(
  postId: string,
  options: {
    onlyApproved?: boolean
    includeReplies?: boolean
  } = {}
): Promise<Comment[]> {
  const db = getClient()
  const { onlyApproved = true, includeReplies = true } = options

  let sql = `
    SELECT
      c.id,
      c.post_id,
      c.parent_id,
      c.author_name,
      c.author_email,
      c.author_website,
      c.content,
      c.is_approved,
      c.created_at,
      p.title as post_title,
      p.slug as post_slug
    FROM comments c
    LEFT JOIN posts p ON c.post_id = p.id
    WHERE c.post_id = ?
  `

  const args: (string | number)[] = [postId]

  if (onlyApproved) {
    sql += ' AND c.is_approved = 1'
  }

  if (!includeReplies) {
    sql += ' AND c.parent_id IS NULL'
  }

  sql += ' ORDER BY c.created_at DESC'

  const result = await db.execute({ sql, args })

  return result.rows.map(mapRowToComment)
}

/**
 * 获取待审核评论列表
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns 评论列表和总数
 */
export async function findPending(
  page: number = 1,
  pageSize: number = 20
): Promise<{ comments: Comment[]; total: number }> {
  const db = getClient()

  // 获取总数
  const countResult = await db.execute({
    sql: 'SELECT COUNT(*) as count FROM comments WHERE is_approved = 0',
    args: []
  })
  const total = Number(countResult.rows[0].count)

  // 获取列表
  const offset = (page - 1) * pageSize
  const result = await db.execute({
    sql: `
      SELECT
        c.id,
        c.post_id,
        c.parent_id,
        c.author_name,
        c.author_email,
        c.author_website,
        c.content,
        c.is_approved,
        c.created_at,
        p.title as post_title,
        p.slug as post_slug
      FROM comments c
      LEFT JOIN posts p ON c.post_id = p.id
      WHERE c.is_approved = 0
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [pageSize, offset]
  })

  return {
    comments: result.rows.map(mapRowToComment),
    total
  }
}

/**
 * 获取所有评论（管理后台）
 * @param page - 页码
 * @param pageSize - 每页数量
 * @returns 评论列表和总数
 */
export async function findAll(
  page: number = 1,
  pageSize: number = 20
): Promise<{ comments: Comment[]; total: number }> {
  const db = getClient()

  // 获取总数
  const countResult = await db.execute({
    sql: 'SELECT COUNT(*) as count FROM comments',
    args: []
  })
  const total = Number(countResult.rows[0].count)

  // 获取列表
  const offset = (page - 1) * pageSize
  const result = await db.execute({
    sql: `
      SELECT
        c.id,
        c.post_id,
        c.parent_id,
        c.author_name,
        c.author_email,
        c.author_website,
        c.content,
        c.is_approved,
        c.created_at,
        p.title as post_title,
        p.slug as post_slug
      FROM comments c
      LEFT JOIN posts p ON c.post_id = p.id
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [pageSize, offset]
  })

  return {
    comments: result.rows.map(mapRowToComment),
    total
  }
}

/**
 * 审核评论
 * @param id - 评论 ID
 * @param isApproved - 是否通过
 * @returns 更新后的评论
 */
export async function approve(id: string, isApproved: boolean): Promise<Comment | null> {
  const db = getClient()

  await db.execute({
    sql: 'UPDATE comments SET is_approved = ? WHERE id = ?',
    args: [isApproved ? 1 : 0, id]
  })

  return findById(id)
}

interface UpdateCommentData {
  content?: string
  isApproved?: boolean
}

/**
 * 更新评论
 * @param id - 评论 ID
 * @param input - 更新数据
 * @returns 更新后的评论
 */
export async function update(id: string, input: UpdateCommentData): Promise<Comment | null> {
  const db = getClient()

  const fields: string[] = []
  const args: (string | number)[] = []

  if (input.content !== undefined) {
    fields.push('content = ?')
    args.push(input.content)
  }

  if (input.isApproved !== undefined) {
    fields.push('is_approved = ?')
    args.push(input.isApproved ? 1 : 0)
  }

  if (fields.length === 0) {
    return findById(id)
  }

  args.push(id)

  await db.execute({
    sql: `UPDATE comments SET ${fields.join(', ')} WHERE id = ?`,
    args
  })

  return findById(id)
}

/**
 * 删除评论
 * @param id - 评论 ID
 * @returns 是否删除成功
 */
export async function remove(id: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'DELETE FROM comments WHERE id = ?',
    args: [id]
  })

  return result.rowsAffected > 0
}

/**
 * 获取文章评论数
 * @param postId - 文章 ID
 * @param onlyApproved - 只计算已审核评论
 * @returns 评论数量
 */
export async function countByPostId(
  postId: string,
  onlyApproved: boolean = true
): Promise<number> {
  const db = getClient()

  let sql = 'SELECT COUNT(*) as count FROM comments WHERE post_id = ?'
  const args: (string | number)[] = [postId]

  if (onlyApproved) {
    sql += ' AND is_approved = 1'
  }

  const result = await db.execute({ sql, args })
  return Number(result.rows[0].count)
}

/**
 * 将数据库行映射为 Comment 对象
 */
function mapRowToComment(row: Record<string, unknown>): Comment {
  return {
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at),
    post: {
      title: String(row.post_title),
      slug: String(row.post_slug)
    }
  }
}
