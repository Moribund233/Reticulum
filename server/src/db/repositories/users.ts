import { getClient } from '../index.js'
import type { User, UserCreateInput, UserUpdateInput } from '../../types/index.js'

/**
 * 用户数据访问层
 */

/**
 * 获取所有用户
 * @returns 用户列表
 */
export async function findAll(): Promise<User[]> {
  const db = getClient()

  const sql = `
    SELECT
      id,
      username,
      email,
      display_name,
      avatar,
      bio,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    ORDER BY created_at DESC
  `

  const result = await db.execute(sql)

  return result.rows.map((row) => ({
    id: String(row.id),
    username: String(row.username),
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : undefined,
    avatar: row.avatar ? String(row.avatar) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    role: row.role as 'admin' | 'user',
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }))
}

/**
 * 根据 ID 获取用户
 * @param id 用户 ID
 * @returns 用户或 null
 */
export async function findById(id: string): Promise<User | null> {
  const db = getClient()

  const sql = `
    SELECT
      id,
      username,
      email,
      display_name,
      avatar,
      bio,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    WHERE id = ?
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
    username: String(row.username),
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : undefined,
    avatar: row.avatar ? String(row.avatar) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    role: row.role as 'admin' | 'user',
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

/**
 * 根据用户名获取用户
 * @param username 用户名
 * @returns 用户或 null
 */
export async function findByUsername(username: string): Promise<User | null> {
  const db = getClient()

  const sql = `
    SELECT
      id,
      username,
      email,
      display_name,
      avatar,
      bio,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    WHERE username = ?
  `

  const result = await db.execute({
    sql,
    args: [username]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return {
    id: String(row.id),
    username: String(row.username),
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : undefined,
    avatar: row.avatar ? String(row.avatar) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    role: row.role as 'admin' | 'user',
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

/**
 * 根据邮箱获取用户
 * @param email 邮箱
 * @returns 用户或 null
 */
export async function findByEmail(email: string): Promise<User | null> {
  const db = getClient()

  const sql = `
    SELECT
      id,
      username,
      email,
      display_name,
      avatar,
      bio,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    WHERE email = ?
  `

  const result = await db.execute({
    sql,
    args: [email]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return {
    id: String(row.id),
    username: String(row.username),
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : undefined,
    avatar: row.avatar ? String(row.avatar) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    role: row.role as 'admin' | 'user',
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

/**
 * 根据用户名或邮箱获取用户（用于登录）
 * @param usernameOrEmail 用户名或邮箱
 * @returns 用户或 null
 */
export async function findByUsernameOrEmail(usernameOrEmail: string): Promise<(User & { passwordHash: string }) | null> {
  const db = getClient()

  const sql = `
    SELECT
      id,
      username,
      email,
      password_hash,
      display_name,
      avatar,
      bio,
      role,
      is_active,
      created_at,
      updated_at
    FROM users
    WHERE username = ? OR email = ?
  `

  const result = await db.execute({
    sql,
    args: [usernameOrEmail, usernameOrEmail]
  })

  if (result.rows.length === 0) {
    return null
  }

  const row = result.rows[0]
  return {
    id: String(row.id),
    username: String(row.username),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    displayName: row.display_name ? String(row.display_name) : undefined,
    avatar: row.avatar ? String(row.avatar) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    role: row.role as 'admin' | 'user',
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  }
}

/**
 * 创建用户
 * @param data 用户数据
 * @returns 创建的用户
 */
export async function create(data: UserCreateInput): Promise<User> {
  const db = getClient()

  await db.execute({
    sql: `
      INSERT INTO users (id, username, email, password_hash, display_name, avatar, bio, role, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'), datetime('now', 'localtime'))
    `,
    args: [
      data.id,
      data.username,
      data.email,
      data.passwordHash,
      data.displayName || null,
      data.avatar || null,
      data.bio || null,
      data.role || 'user',
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1
    ]
  })

  const user = await findById(data.id)
  if (!user) {
    throw new Error('Failed to create user')
  }
  return user
}

/**
 * 更新用户
 * @param id 用户 ID
 * @param data 更新数据
 * @returns 更新后的用户
 */
export async function update(id: string, data: UserUpdateInput): Promise<User | null> {
  const db = getClient()

  const existing = await findById(id)
  if (!existing) {
    return null
  }

  const updates: string[] = []
  const values: (string | number | null)[] = []

  if (data.username !== undefined) {
    updates.push('username = ?')
    values.push(data.username)
  }
  if (data.email !== undefined) {
    updates.push('email = ?')
    values.push(data.email)
  }
  if (data.passwordHash !== undefined) {
    updates.push('password_hash = ?')
    values.push(data.passwordHash)
  }
  if (data.displayName !== undefined) {
    updates.push('display_name = ?')
    values.push(data.displayName || null)
  }
  if (data.avatar !== undefined) {
    updates.push('avatar = ?')
    values.push(data.avatar || null)
  }
  if (data.bio !== undefined) {
    updates.push('bio = ?')
    values.push(data.bio || null)
  }
  if (data.role !== undefined) {
    updates.push('role = ?')
    values.push(data.role)
  }
  if (data.isActive !== undefined) {
    updates.push('is_active = ?')
    values.push(data.isActive ? 1 : 0)
  }

  updates.push("updated_at = datetime('now', 'localtime')")

  if (updates.length > 0) {
    await db.execute({
      sql: `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      args: [...values, id]
    })
  }

  return findById(id)
}

/**
 * 删除用户
 * @param id 用户 ID
 * @returns 是否删除成功
 */
export async function remove(id: string): Promise<boolean> {
  const db = getClient()
  const result = await db.execute({
    sql: 'DELETE FROM users WHERE id = ?',
    args: [id]
  })
  return result.rowsAffected > 0
}

/**
 * 检查用户名是否已存在
 * @param username 用户名
 * @param excludeId 排除的 ID（用于更新时）
 * @returns 是否存在
 */
export async function usernameExists(username: string, excludeId?: string): Promise<boolean> {
  const db = getClient()

  let sql = 'SELECT 1 FROM users WHERE username = ?'
  const args: (string | number)[] = [username]

  if (excludeId) {
    sql += ' AND id != ?'
    args.push(excludeId)
  }

  const result = await db.execute({ sql, args })
  return result.rows.length > 0
}

/**
 * 检查邮箱是否已存在
 * @param email 邮箱
 * @param excludeId 排除的 ID（用于更新时）
 * @returns 是否存在
 */
export async function emailExists(email: string, excludeId?: string): Promise<boolean> {
  const db = getClient()

  let sql = 'SELECT 1 FROM users WHERE email = ?'
  const args: (string | number)[] = [email]

  if (excludeId) {
    sql += ' AND id != ?'
    args.push(excludeId)
  }

  const result = await db.execute({ sql, args })
  return result.rows.length > 0
}

export default {
  findAll,
  findById,
  findByUsername,
  findByEmail,
  findByUsernameOrEmail,
  create,
  update,
  remove,
  usernameExists,
  emailExists
}
