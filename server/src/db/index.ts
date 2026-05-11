import { createClient, Client } from '@libsql/client'
import { join, dirname, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * 数据库连接实例
 */
let client: Client | null = null

/**
 * 数据库配置选项
 */
export interface DatabaseConfig {
  url: string
  authToken?: string
}

/**
 * 管理员配置
 */
export interface AdminConfig {
  id: string
  username: string
  email: string
  password: string
}

/**
 * 测试模式标志
 */
let testMode = false
let testClient: Client | null = null

/**
 * 设置测试模式
 * @param testDbClient 测试数据库客户端
 */
export function setTestClient(testDbClient: Client): void {
  testMode = true
  testClient = testDbClient
}

/**
 * 清除测试模式
 */
export function clearTestClient(): void {
  testMode = false
  testClient = null
}

/**
 * 获取数据库连接实例（单例模式）
 * @param config 数据库配置
 * @returns Client 实例
 */
export function getClient(config?: Partial<DatabaseConfig>): Client {
  // 如果在测试模式，返回测试客户端
  if (testMode && testClient) {
    return testClient
  }

  if (client) {
    return client
  }

  const url = config?.url || process.env.DATABASE_URL || `file:${join(__dirname, '../../data/reticulum.db')}`
  const authToken = config?.authToken || process.env.DATABASE_AUTH_TOKEN

  // 如果是本地文件数据库，确保目录存在
  if (url.startsWith('file:')) {
    const dbPath = url.slice(5) // 移除 'file:' 前缀
    const dbDir = dirname(dbPath)
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true })
    }
  }

  client = createClient({
    url,
    authToken
  })

  return client
}

/**
 * 关闭数据库连接
 */
export async function closeClient(): Promise<void> {
  if (client) {
    await client.close()
    client = null
  }
}

/**
 * 从环境变量读取管理员配置
 * @returns 管理员配置
 * @throws 如果环境变量未设置则抛出错误
 */
export function getAdminConfigFromEnv(): AdminConfig {
  const username = process.env.ADMIN_USERNAME
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  const missingVars: string[] = []

  if (!username) missingVars.push('ADMIN_USERNAME')
  if (!email) missingVars.push('ADMIN_EMAIL')
  if (!password) missingVars.push('ADMIN_PASSWORD')

  if (missingVars.length > 0) {
    throw new Error(
      `数据库初始化失败：缺少必需的环境变量：${missingVars.join(', ')}\n` +
      `请确保已正确配置 .env 文件，包含管理员账户信息。`
    )
  }

  // 此时 username, email, password 都已被确认不为 undefined
  return {
    id: randomUUID(),
    username: username!,
    email: email!,
    password: password!
  }
}

/**
 * 加密密码
 * @param password 明文密码
 * @returns 加密后的密码哈希
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10
  return bcrypt.hash(password, saltRounds)
}

/**
 * 验证密码
 * @param password 明文密码
 * @param hash 密码哈希
 * @returns 是否匹配
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * 读取 SQL 文件
 * @param filename SQL 文件名
 * @returns SQL 内容
 */
function readSqlFile(filename: string): string {
  const filepath = join(__dirname, filename)
  if (!existsSync(filepath)) {
    throw new Error(`SQL 文件不存在: ${filepath}`)
  }
  return readFileSync(filepath, 'utf-8')
}

/**
 * 初始化数据库表结构
 * @param db 数据库客户端
 */
async function initSchema(db: Client): Promise<void> {
  const schemaSql = readSqlFile('schema.sql')

  // 分割并执行多个 SQL 语句
  const statements = schemaSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  for (const statement of statements) {
    await db.execute(`${statement};`)
  }
}

/**
 * 插入初始数据
 * @param db 数据库客户端
 * @param adminConfig 管理员配置（包含明文密码）
 */
async function initSeedData(db: Client, adminConfig: AdminConfig): Promise<void> {
  // 加密管理员密码
  const passwordHash = await hashPassword(adminConfig.password)

  const seedSql = readSqlFile('seed.sql')

  // 替换参数（使用 split/join 避免 $ 符号冲突）
  let sqlWithParams = seedSql
    .split(':admin_id').join(`'${adminConfig.id}'`)
    .split(':admin_username').join(`'${adminConfig.username}'`)
    .split(':admin_email').join(`'${adminConfig.email}'`)
    .split(':admin_password_hash').join(`'${passwordHash}'`)

  // 分割并执行多个 SQL 语句
  const statements = sqlWithParams
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  for (const statement of statements) {
    await db.execute(`${statement};`)
  }
}

/**
 * 初始化数据库
 * @param skipSeed 是否跳过插入种子数据（用于测试）
 */
export async function initDatabase(skipSeed: boolean = false): Promise<void> {
  const db = getClient()

  // 初始化表结构
  await initSchema(db)

  // 检查是否已有数据
  const result = await db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
  if (result.rows.length === 0) {
    throw new Error('数据库表结构初始化失败')
  }

  // 检查是否已有用户数据
  const usersResult = await db.execute('SELECT COUNT(*) as count FROM users')
  const hasUsers = Number(usersResult.rows[0]?.count || 0) > 0

  // 如果没有用户数据且未跳过种子数据，则插入初始数据
  if (!hasUsers && !skipSeed) {
    // 从环境变量读取管理员配置
    const adminConfig = getAdminConfigFromEnv()

    // 插入种子数据（密码会在函数内部加密）
    await initSeedData(db, adminConfig)
  }
}

/**
 * 获取数据库文件路径
 * 从连接URL中提取文件路径
 * @returns 数据库文件绝对路径
 */
export function getDatabaseFilePath(): string {
  const url = process.env.DATABASE_URL || `file:${join(__dirname, '../../data/reticulum.db')}`
  if (url.startsWith('file:')) {
    const dbPath = url.slice(5)
    // 处理相对路径 — 相对于 process.cwd()
    if (!isAbsolute(dbPath)) {
      return join(process.cwd(), dbPath)
    }
    return dbPath
  }
  // 非本地数据库返回默认路径
  return join(__dirname, '../../data/reticulum.db')
}

/**
 * 检查数据库是否已初始化
 * @returns 是否已初始化
 */
export async function isDatabaseInitialized(): Promise<boolean> {
  try {
    const db = getClient()
    const result = await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('posts', 'categories', 'tags', 'users', 'comments', 'series')"
    )
    return result.rows.length >= 6
  } catch {
    return false
  }
}

/**
 * 重置数据库（删除所有数据）
 * 警告：此操作会删除所有数据，请谨慎使用
 */
export async function resetDatabase(): Promise<void> {
  const db = getClient()

  await db.execute('DELETE FROM post_series')
  await db.execute('DELETE FROM post_tags')
  await db.execute('DELETE FROM comments')
  await db.execute('DELETE FROM posts')
  await db.execute('DELETE FROM series')
  await db.execute('DELETE FROM tags')
  await db.execute('DELETE FROM categories')
  await db.execute('DELETE FROM users')
}

export default {
  getClient,
  closeClient,
  initDatabase,
  isDatabaseInitialized,
  resetDatabase,
  getAdminConfigFromEnv,
  hashPassword,
  verifyPassword
}
