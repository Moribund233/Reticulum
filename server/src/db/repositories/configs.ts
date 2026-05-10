import { getClient } from '../index.js'
import type { SystemConfig } from '../../types/index.js'

/**
 * 系统配置数据访问层
 */

/**
 * 获取配置值
 * @param key 配置键
 * @returns 配置值或null
 */
export async function get(key: string): Promise<string | null> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT value FROM system_configs WHERE key = ?',
    args: [key]
  })

  if (result.rows.length === 0) {
    return null
  }

  return String(result.rows[0].value)
}

/**
 * 获取所有配置
 * @returns 配置列表
 */
export async function getAll(): Promise<SystemConfig[]> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT * FROM system_configs ORDER BY key'
  })

  return result.rows.map(rowToConfig)
}

/**
 * 设置配置值
 * @param key 配置键
 * @param value 配置值
 */
export async function set(key: string, value: string): Promise<void> {
  const db = getClient()

  await db.execute({
    sql: `
      INSERT INTO system_configs (key, value, updated_at)
      VALUES (?, ?, datetime('now', 'localtime'))
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        updated_at = datetime('now', 'localtime')
    `,
    args: [key, value]
  })
}

/**
 * 批量设置配置
 * @param configs 配置键值对
 */
export async function setMany(configs: Record<string, string>): Promise<void> {
  const db = getClient()

  for (const [key, value] of Object.entries(configs)) {
    await db.execute({
      sql: `
        INSERT INTO system_configs (key, value, updated_at)
        VALUES (?, ?, datetime('now', 'localtime'))
        ON CONFLICT(key) DO UPDATE SET
          value = excluded.value,
          updated_at = datetime('now', 'localtime')
      `,
      args: [key, value]
    })
  }
}

/**
 * 删除配置
 * @param key 配置键
 * @returns 是否删除成功
 */
export async function remove(key: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'DELETE FROM system_configs WHERE key = ?',
    args: [key]
  })

  return result.rowsAffected > 0
}

/**
 * 检查配置是否存在
 * @param key 配置键
 * @returns 是否存在
 */
export async function exists(key: string): Promise<boolean> {
  const db = getClient()

  const result = await db.execute({
    sql: 'SELECT COUNT(*) as count FROM system_configs WHERE key = ?',
    args: [key]
  })

  return Number(result.rows[0]?.count || 0) > 0
}

/**
 * 将数据库行转换为配置对象
 * @param row 数据库行
 * @returns 配置对象
 */
function rowToConfig(row: unknown): SystemConfig {
  const r = row as Record<string, unknown>
  return {
    key: String(r.key),
    value: String(r.value),
    updatedAt: String(r.updated_at)
  }
}
