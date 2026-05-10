import { getClient } from '../index.js'
import type { LoginRateLimit } from '../../types/index.js'

/**
 * 登录频率限制数据访问层
 */

// 常量配置
export const MAX_FAILED_ATTEMPTS = 5
export const LOCKOUT_DURATION = 15 * 60 * 1000 // 15分钟（毫秒）

/**
 * 将数据库行转换为登录频率限制对象
 * @param row 数据库行
 * @returns 登录频率限制对象
 */
function rowToLoginRateLimit(row: unknown): LoginRateLimit {
  const r = row as Record<string, unknown>
  return {
    ipAddress: String(r.ip_address),
    failedAttempts: Number(r.failed_attempts),
    lockedUntil: r.locked_until ? String(r.locked_until) : undefined,
    lastAttemptAt: String(r.last_attempt_at),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at)
  }
}

/**
 * 根据 IP 地址获取登录频率限制记录
 * @param ipAddress IP 地址
 * @returns 登录频率限制记录或 null
 */
export async function getByIpAddress(ipAddress: string): Promise<LoginRateLimit | null> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT * FROM login_rate_limits WHERE ip_address = ?',
    args: [ipAddress]
  })

  if (result.rows.length === 0) {
    return null
  }

  return rowToLoginRateLimit(result.rows[0])
}

/**
 * 创建或更新登录失败记录
 * @param ipAddress IP 地址
 * @returns 更新后的记录
 */
export async function upsertLoginFailure(ipAddress: string): Promise<LoginRateLimit> {
  const db = getClient()

  // 先尝试获取现有记录
  const existing = await getByIpAddress(ipAddress)

  if (existing) {
    // 更新现有记录
    const newFailedAttempts = existing.failedAttempts + 1
    const shouldLock = newFailedAttempts >= MAX_FAILED_ATTEMPTS
    const lockedUntil: string | null = shouldLock
      ? new Date(Date.now() + LOCKOUT_DURATION).toISOString()
      : existing.lockedUntil || null

    await db.execute({
      sql: `
        UPDATE login_rate_limits
        SET failed_attempts = ?, locked_until = ?, last_attempt_at = datetime('now', 'localtime'), updated_at = datetime('now', 'localtime')
        WHERE ip_address = ?
      `,
      args: [newFailedAttempts, lockedUntil, ipAddress]
    })
  } else {
    // 创建新记录
    await db.execute({
      sql: `
        INSERT INTO login_rate_limits (ip_address, failed_attempts, locked_until, last_attempt_at, created_at, updated_at)
        VALUES (?, 1, NULL, datetime('now', 'localtime'), datetime('now', 'localtime'), datetime('now', 'localtime'))
      `,
      args: [ipAddress]
    })
  }

  // 返回更新后的记录
  const result = await db.execute({
    sql: 'SELECT * FROM login_rate_limits WHERE ip_address = ?',
    args: [ipAddress]
  })

  return rowToLoginRateLimit(result.rows[0])
}

/**
 * 重置登录失败记录（登录成功时调用）
 * @param ipAddress IP 地址
 * @returns 是否成功重置
 */
export async function resetLoginFailures(ipAddress: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'DELETE FROM login_rate_limits WHERE ip_address = ?',
    args: [ipAddress]
  })

  return result.rowsAffected > 0
}

/**
 * 获取所有登录频率限制记录（分页）
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 分页结果
 */
export async function getRateLimits(
  page: number = 1,
  pageSize: number = 20
): Promise<{ data: LoginRateLimit[]; pagination: { page: number; pageSize: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean } }> {
  const db = getClient()
  const offset = (page - 1) * pageSize

  // 获取总数
  const countResult = await db.execute({
    sql: 'SELECT COUNT(*) as total FROM login_rate_limits'
  })
  const total = Number(countResult.rows[0]?.total || 0)

  // 获取记录列表
  const result = await db.execute({
    sql: `
      SELECT * FROM login_rate_limits
      ORDER BY updated_at DESC
      LIMIT ? OFFSET ?
    `,
    args: [pageSize, offset]
  })

  const data = result.rows.map(rowToLoginRateLimit)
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
 * 更新 IP 锁定到期时间
 * @param ipAddress IP 地址
 * @param lockedUntil 锁定到期时间（ISO 格式），null 表示解除锁定
 * @returns 是否更新成功
 */
export async function updateLockedUntil(
  ipAddress: string,
  lockedUntil: string | null
): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: `
      UPDATE login_rate_limits
      SET locked_until = ?, updated_at = datetime('now', 'localtime')
      WHERE ip_address = ?
    `,
    args: [lockedUntil, ipAddress]
  })

  return result.rowsAffected > 0
}

/**
 * 清理过期的登录频率限制记录
 * @returns 清理的记录数
 */
export async function cleanupExpiredRateLimits(): Promise<number> {
  const db = getClient()

  const result = await db.execute({
    sql: `
      DELETE FROM login_rate_limits
      WHERE locked_until IS NOT NULL
      AND locked_until < datetime('now', 'localtime')
      AND failed_attempts >= ?
    `,
    args: [MAX_FAILED_ATTEMPTS]
  })

  return result.rowsAffected
}

/**
 * 删除指定 IP 的记录
 * @param ipAddress IP 地址
 * @returns 是否删除成功
 */
export async function deleteByIpAddress(ipAddress: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'DELETE FROM login_rate_limits WHERE ip_address = ?',
    args: [ipAddress]
  })

  return result.rowsAffected > 0
}

/**
 * 检查 IP 是否被锁定
 * @param ipAddress IP 地址
 * @returns 锁定状态和剩余秒数
 */
export async function checkIPLocked(ipAddress: string): Promise<{ locked: boolean; remainingSeconds: number }> {
  const record = await getByIpAddress(ipAddress)

  if (!record || !record.lockedUntil) {
    return { locked: false, remainingSeconds: 0 }
  }

  const lockedUntil = new Date(record.lockedUntil).getTime()
  const now = Date.now()

  if (lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((lockedUntil - now) / 1000)
    }
  }

  return { locked: false, remainingSeconds: 0 }
}
