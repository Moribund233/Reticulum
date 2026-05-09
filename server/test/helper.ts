/**
 * 测试辅助函数
 * 提供测试用的 Fastify 应用实例构建和清理功能
 */

import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import multipart from '@fastify/multipart'
import { createClient, Client } from '@libsql/client'
import type { FastifyInstance } from 'fastify'
import { setTestClient, clearTestClient } from '../src/db/index.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * 全局测试数据库客户端
 */
let testDbClient: Client | null = null
let testAdminId: string | null = null

/**
 * 获取或创建测试数据库客户端
 */
async function getTestDatabase(): Promise<{ client: Client; adminId: string }> {
  if (testDbClient && testAdminId) {
    return { client: testDbClient, adminId: testAdminId }
  }

  testDbClient = createClient({
    url: ':memory:'
  })

  // 读取并执行 schema.sql
  const schemaPath = join(__dirname, '../src/db/schema.sql')
  const schema = readFileSync(schemaPath, 'utf-8')
  await testDbClient.executeMultiple(schema)

  // 创建测试管理员账户
  testAdminId = randomUUID()
  const hashedPassword = await bcrypt.hash('test_password_123', 10)

  await testDbClient.execute({
    sql: `INSERT INTO users (id, username, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [testAdminId, 'test_admin', 'test@example.com', hashedPassword, 'admin', 1]
  })

  // 插入一些测试数据
  await insertTestData(testDbClient, testAdminId)

  // 设置测试客户端
  setTestClient(testDbClient)

  return { client: testDbClient, adminId: testAdminId }
}

/**
 * 插入测试数据
 */
async function insertTestData(db: Client, adminId: string) {
  // 创建测试分类
  const categoryId = randomUUID()
  await db.execute({
    sql: `INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)`,
    args: [categoryId, '技术', 'technology', '技术相关文章']
  })

  // 创建测试标签
  const tagId = randomUUID()
  await db.execute({
    sql: `INSERT INTO tags (id, name, slug) VALUES (?, ?, ?)`,
    args: [tagId, 'Vue', 'vue']
  })

  // 创建测试文章（category_id 直接存储在 posts 表）
  const postId = randomUUID()
  await db.execute({
    sql: `INSERT INTO posts (id, title, slug, excerpt, content, status, author_id, category_id, published_at, created_at, updated_at, view_count)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'), datetime('now'), ?)`,
    args: [postId, '测试文章', 'test-post', '这是一篇测试文章', '# 测试文章\n\n这是内容', 'published', adminId, categoryId, 0]
  })

  // 关联文章和标签
  await db.execute({
    sql: `INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)`,
    args: [postId, tagId]
  })
}

/**
 * 关闭测试数据库
 */
export async function closeTestDatabase(): Promise<void> {
  if (testDbClient) {
    await testDbClient.close()
    testDbClient = null
    testAdminId = null
    clearTestClient()
  }
}

/**
 * 构建测试应用实例
 * @returns Fastify 实例
 */
export async function build(): Promise<FastifyInstance> {
  // 确保测试数据库已初始化
  await getTestDatabase()

  const app = Fastify({
    logger: false
  })

  // 注册 CORS
  await app.register(cors, {
    origin: true,
    credentials: true
  })

  // 注册 multipart（upload 路由依赖）
  await app.register(multipart, {
    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 10
    }
  })

  // 注册 Swagger
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Reticulum API',
        description: 'Reticulum Blog API Documentation',
        version: '1.0.0'
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: 'Development server'
        }
      ]
    }
  })

  await app.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true
    }
  })

  // 注册路由
  await app.register(import('../src/routes/root.js'))
  await app.register(import('../src/routes/posts/index.js'), { prefix: '/api/posts' })
  await app.register(import('../src/routes/categories/index.js'), { prefix: '/api/categories' })
  await app.register(import('../src/routes/tags/index.js'), { prefix: '/api/tags' })
  await app.register(import('../src/routes/comments/index.js'), { prefix: '/api/comments' })
  await app.register(import('../src/routes/upload/index.js'), { prefix: '/api/upload' })
  await app.register(import('../src/routes/rss/index.js'), { prefix: '/rss' })

  return app
}

/**
 * 测试上下文接口
 */
export interface TestContext {
  after: (fn: () => void | Promise<void>) => void
}

/**
 * 构建并配置测试应用
 * @param context 测试上下文
 * @returns Fastify 实例
 */
export async function buildTestApp(context?: TestContext): Promise<FastifyInstance> {
  const app = await build()

  // 如果有测试上下文，注册清理函数
  if (context) {
    context.after(async () => {
      await app.close()
    })
  }

  return app
}
