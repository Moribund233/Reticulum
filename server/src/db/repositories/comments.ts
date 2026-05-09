import { getClient } from '../index.js'
import type { Comment, CommentWithReplies, CreateCommentInput } from '../../types/index.js'

/**
 * 评论数据访问层
 */

/**
 * 根据文章 ID 获取评论列表
 * @param postId 文章 ID
 * @param options 选项
 * @returns 评论列表（包含回复）
 */
export async function findByPostId(
  postId: string,
  options?: {
    approvedOnly?: boolean
  }
): Promise<CommentWithReplies[]> {
  const db = getClient()

  let whereClause = 'WHERE c.post_id = ?'
  const params: string[] = [postId]

  if (options?.approvedOnly !== false) {
    whereClause += ' AND c.is_approved = 1'
  }

  const sql = `
    SELECT
      c.id,
      c.post_id,
      c.parent_id,
      c.author_name,
      c.author_email,
      c.author_website,
      c.content,
      c.is_approved,
      c.created_at
    FROM comments c
    ${whereClause}
    ORDER BY c.created_at ASC
  `

  const result = await db.execute({
    sql,
    args: params
  })

  const comments: Comment[] = result.rows.map((row) => ({
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at)
  }))

  // 构建评论树结构
  const commentMap = new Map<string, CommentWithReplies>()
  const rootComments: CommentWithReplies[] = []

  // 首先将所有评论放入 map
  comments.forEach((comment) => {
    commentMap.set(comment.id, { ...comment, replies: [] })
  })

  // 然后构建树结构
  comments.forEach((comment) => {
    const commentWithReplies = commentMap.get(comment.id)!
    if (comment.parentId) {
      const parent = commentMap.get(comment.parentId)
      if (parent) {
        parent.replies.push(commentWithReplies)
      }
    } else {
      rootComments.push(commentWithReplies)
    }
  })

  return rootComments
}

/**
 * 根据 ID 获取评论
 * @param id 评论 ID
 * @returns 评论或 null
 */
export async function findById(id: string): Promise<Comment | null> {
  const db = getClient()

  const sql = `
    SELECT
      c.id,
      c.post_id,
      c.parent_id,
      c.author_name,
      c.author_email,
      c.author_website,
      c.content,
      c.is_approved,
      c.created_at
    FROM comments c
    WHERE c.id = ?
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
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at)
  }
}

/**
 * 创建评论
 * @param input 评论输入
 * @returns 创建的评论
 */
export async function create(input: CreateCommentInput): Promise<Comment> {
  const db = getClient()
  const { randomUUID } = await import('node:crypto')

  const id = randomUUID()

  const sql = `
    INSERT INTO comments (
      id, post_id, parent_id, author_name, author_email,
      author_website, content, is_approved, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
    RETURNING *
  `

  const result = await db.execute({
    sql,
    args: [
      id,
      input.postId,
      input.parentId || null,
      input.authorName,
      input.authorEmail,
      input.authorWebsite || null,
      input.content,
      input.isApproved !== false ? 1 : 0
    ]
  })

  const row = result.rows[0]
  return {
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at)
  }
}

/**
 * 删除评论
 * @param id 评论 ID
 * @returns 是否成功
 */
export async function remove(id: string): Promise<boolean> {
  const db = getClient()

  const sql = 'DELETE FROM comments WHERE id = ?'
  const result = await db.execute({
    sql,
    args: [id]
  })

  return result.rowsAffected > 0
}

/**
 * 审核评论
 * @param id 评论 ID
 * @param approved 是否通过
 * @returns 更新后的评论
 */
export async function approve(id: string, approved: boolean): Promise<Comment | null> {
  const db = getClient()

  const sql = `
    UPDATE comments
    SET is_approved = ?
    WHERE id = ?
    RETURNING *
  `

  const result = await db.execute({
    sql,
    args: [approved ? 1 : 0, id]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return {
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at)
  }
}

/**
 * 获取文章评论数量
 * @param postId 文章 ID
 * @param approvedOnly 是否只统计已审核评论
 * @returns 评论数量
 */
export async function countByPostId(
  postId: string,
  approvedOnly: boolean = true
): Promise<number> {
  const db = getClient()

  let sql = 'SELECT COUNT(*) as count FROM comments WHERE post_id = ?'
  const params: string[] = [postId]

  if (approvedOnly) {
    sql += ' AND is_approved = 1'
  }

  const result = await db.execute({
    sql,
    args: params
  })

  return Number(result.rows[0]?.count || 0)
}

/**
 * 获取所有评论（分页）
 * @param page 页码
 * @param pageSize 每页数量
 * @param approvedOnly 是否只返回已审核
 * @returns 评论列表和总数
 */
export async function findAll(
  page: number = 1,
  pageSize: number = 20,
  approvedOnly?: boolean
): Promise<{ comments: Comment[]; total: number }> {
  const db = getClient()
  const offset = (page - 1) * pageSize

  let whereClause = 'WHERE 1=1'
  const params: (string | number)[] = []

  if (approvedOnly !== undefined) {
    whereClause += ' AND c.is_approved = ?'
    params.push(approvedOnly ? 1 : 0)
  }

  const countResult = await db.execute({
    sql: `SELECT COUNT(*) as total FROM comments c ${whereClause}`,
    args: params
  })
  const total = Number(countResult.rows[0]?.total || 0)

  const sql = `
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
    ${whereClause}
    ORDER BY c.created_at DESC
    LIMIT ? OFFSET ?
  `

  const result = await db.execute({
    sql,
    args: [...params, pageSize, offset]
  })

  const comments: Comment[] = result.rows.map((row) => ({
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at),
    post: row.post_title
      ? {
          title: String(row.post_title),
          slug: String(row.post_slug)
        }
      : undefined
  }))

  return { comments, total }
}

/**
 * 获取待审核评论列表
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 评论列表和总数
 */
export async function findPending(
  page: number = 1,
  pageSize: number = 20
): Promise<{ comments: Comment[]; total: number }> {
  const db = getClient()
  const offset = (page - 1) * pageSize

  // 获取总数
  const countResult = await db.execute({
    sql: 'SELECT COUNT(*) as total FROM comments WHERE is_approved = 0',
    args: []
  })
  const total = Number(countResult.rows[0]?.total || 0)

  // 获取列表
  const sql = `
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
  `

  const result = await db.execute({
    sql,
    args: [pageSize, offset]
  })

  const comments: Comment[] = result.rows.map((row) => ({
    id: String(row.id),
    postId: String(row.post_id),
    parentId: row.parent_id ? String(row.parent_id) : undefined,
    authorName: String(row.author_name),
    authorEmail: String(row.author_email),
    authorWebsite: row.author_website ? String(row.author_website) : undefined,
    content: String(row.content),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at),
    post: row.post_title
      ? {
          title: String(row.post_title),
          slug: String(row.post_slug)
        }
      : undefined
  }))

  return { comments, total }
}
