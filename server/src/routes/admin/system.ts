import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { getClient, getDatabaseFilePath, resetDatabase } from '../../db/index.js'
import { getRequestStats, getAverageResponseTime, resetRequestStats } from '../../plugins/request-stats.js'

const execAsync = promisify(exec)

/**
 * 系统管理路由（管理员）
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取系统状态信息
   * @route GET /api/admin/system/status
   */
  fastify.get('/system/status', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'System'],
      summary: '获取系统状态',
      description: '获取服务器运行状态、资源使用情况等（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                uptime: { type: 'number' },
                nodeVersion: { type: 'string' },
                environment: { type: 'string' },
                appVersion: { type: 'string' },
                platform: { type: 'string' },
                cpu: {
                  type: 'object',
                  properties: {
                    loadavg: { type: 'array', items: { type: 'number' } },
                    cores: { type: 'number' }
                  }
                },
                memory: {
                  type: 'object',
                  properties: {
                    used: { type: 'number' },
                    total: { type: 'number' },
                    percentage: { type: 'number' },
                    rss: { type: 'number' },
                    heapUsed: { type: 'number' },
                    heapTotal: { type: 'number' }
                  }
                },
                database: {
                  type: 'object',
                  properties: {
                    size: { type: 'number' },
                    path: { type: 'string' }
                  }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const memoryUsage = process.memoryUsage()
      const totalMemory = os.totalmem()
      const freeMemory = os.freemem()
      const usedMemory = totalMemory - freeMemory

      // 获取数据库文件大小
      let dbSize = 0
      let dbPath = ''
      try {
        dbPath = getDatabaseFilePath()
        const dbStats = await stat(dbPath)
        dbSize = dbStats.size
      } catch {
        // 数据库文件可能不存在
      }

      const status = {
        uptime: process.uptime(),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
        appVersion: process.env.npm_package_version || '1.0.0',
        platform: process.platform,
        cpu: {
          loadavg: os.loadavg(),
          cores: os.cpus().length
        },
        memory: {
          used: usedMemory,
          total: totalMemory,
          percentage: Math.round((usedMemory / totalMemory) * 100),
          rss: memoryUsage.rss,
          heapUsed: memoryUsage.heapUsed,
          heapTotal: memoryUsage.heapTotal
        },
        database: {
          size: dbSize,
          path: dbPath
        }
      }

      return reply.send({
        success: true,
        data: status,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get system status error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取系统状态失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 获取请求统计数据
   * @route GET /api/admin/system/request-stats
   */
  fastify.get('/system/request-stats', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'System'],
      summary: '获取请求统计',
      description: '获取 API 请求统计数据（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                totalRequests: { type: 'number', description: '总请求数' },
                totalPageViews: { type: 'number', description: '页面浏览总数' },
                avgResponseTime: { type: 'number', description: '平均响应时间(ms)' },
                errorCount: { type: 'number', description: '5xx错误数' },
                warnCount: { type: 'number', description: '4xx错误数' },
                infoCount: { type: 'number', description: '成功请求数' },
                statusCodes: { type: 'object', description: '状态码分布' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      // 从内存中获取实时请求统计
      const requestStats = getRequestStats()
      const avgResponseTime = getAverageResponseTime()

      // 从数据库获取页面浏览统计
      const db = getClient()
      const result = await db.execute({
        sql: 'SELECT COUNT(*) as total FROM page_views'
      })
      const totalPageViews = Number(result.rows[0]?.total || 0)

      // 合并统计数据
      const stats = {
        totalRequests: requestStats.totalRequests,
        totalPageViews,
        avgResponseTime,
        errorCount: requestStats.errorCount,
        warnCount: requestStats.warnCount,
        infoCount: requestStats.infoCount,
        statusCodes: requestStats.statusCodes
      }

      return reply.send({
        success: true,
        data: stats,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get system stats error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取请求统计失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 导出数据库
   * @route GET /api/admin/system/export-db
   */
  fastify.get('/system/export-db', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'System'],
      summary: '导出数据库',
      description: '导出 SQLite 数据库文件（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                downloadUrl: { type: 'string' },
                filename: { type: 'string' },
                size: { type: 'number' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const dbPath = getDatabaseFilePath()
      const stats = await stat(dbPath)
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const filename = `reticulum-backup-${timestamp}.db`

      return reply.send({
        success: true,
        data: {
          downloadUrl: `/api/admin/system/download-db?filename=${encodeURIComponent(filename)}`,
          filename,
          size: stats.size
        },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Export database error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '导出数据库失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 下载数据库文件
   * @route GET /api/admin/system/download-db
   */
  fastify.get('/system/download-db', {
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const dbPath = getDatabaseFilePath()
      const query = request.query as { filename?: string }
      const filename = query.filename || 'blog.db'

      const data = await readFile(dbPath)

      return reply
        .header('Content-Type', 'application/octet-stream')
        .header('Content-Disposition', `attachment; filename="${filename}"`)
        .send(data)
    } catch (error) {
      fastify.log.error('Download database error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '下载数据库失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 导出 SQL 文件
   * @route GET /api/admin/system/export-sql
   */
  fastify.get('/system/export-sql', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'System'],
      summary: '导出 SQL',
      description: '导出数据库为 SQL 文件（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                downloadUrl: { type: 'string' },
                filename: { type: 'string' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const dbPath = getDatabaseFilePath()
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const filename = `reticulum-backup-${timestamp}.sql`

      // 使用 sqlite3 命令导出 SQL
      const { stdout, stderr } = await execAsync(`sqlite3 "${dbPath}" .dump`)

      if (stderr) {
        throw new Error(stderr)
      }

      // 保存 SQL 文件到临时目录
      const tempPath = path.join(process.cwd(), 'temp', filename)
      await mkdir(path.dirname(tempPath), { recursive: true })
      await writeFile(tempPath, stdout, 'utf-8')

      return reply.send({
        success: true,
        data: {
          downloadUrl: `/api/admin/system/download-sql?filename=${encodeURIComponent(filename)}`,
          filename
        },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Export SQL error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '导出 SQL 失败，请确保 sqlite3 命令行工具已安装',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 下载 SQL 文件
   * @route GET /api/admin/system/download-sql
   */
  fastify.get('/system/download-sql', {
    preHandler: [fastify.requireAdmin]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as { filename?: string }
      const filename = query.filename || 'backup.sql'
      const filePath = path.join(process.cwd(), 'temp', filename)

      const data = await readFile(filePath)

      return reply
        .header('Content-Type', 'application/sql')
        .header('Content-Disposition', `attachment; filename="${filename}"`)
        .send(data)
    } catch (error) {
      fastify.log.error('Download SQL error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '下载 SQL 文件失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 重置数据库（危险操作）
   * @route POST /api/admin/system/reset-db
   */
  fastify.post('/system/reset-db', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'System'],
      summary: '重置数据库',
      description: '⚠️ 危险操作：清空所有数据并重新初始化数据库（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        properties: {
          confirm: { type: 'boolean', description: '确认重置' }
        },
        required: ['confirm']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = request.body as { confirm: boolean }
      const { confirm } = body

      if (!confirm) {
        return reply.status(400).send({
          success: false,
          error: '需要确认参数',
          timestamp: new Date().toISOString()
        })
      }

      // 重置数据库（清空所有数据）
      await resetDatabase()

      // 重新初始化数据库（重建表结构和种子数据）
      const { initDatabase } = await import('../../db/index.js')
      await initDatabase()

      return reply.send({
        success: true,
        message: '数据库已重置并重新初始化',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Reset database error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '重置数据库失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 重置请求统计数据
   * @route POST /api/admin/system/reset-stats
   */
  fastify.post('/system/reset-stats', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Admin', 'System'],
      summary: '重置请求统计',
      description: '重置内存中的请求统计数据（需要管理员权限）',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      resetRequestStats()
      return reply.send({
        success: true,
        message: '请求统计数据已重置',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Reset stats error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '重置统计数据失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
