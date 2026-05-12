import 'dotenv/config'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import Fastify, { FastifyInstance } from 'fastify'
import AutoLoad from '@fastify/autoload'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import compress from '@fastify/compress'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import jwt from '@fastify/jwt'
import multipart from '@fastify/multipart'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

/**
 * 创建并配置 Fastify 应用实例
 * @returns Fastify 实例
 */
export async function buildApp(): Promise<FastifyInstance> {
  const isWindows = process.platform === 'win32'
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport: process.env.NODE_ENV === 'development'
        ? {
            target: 'pino-pretty',
            options: {
              colorize: !isWindows, // Windows terminal may not support ANSI colors
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
              messageFormat: '{msg}'
            }
          }
        : undefined
    },
    disableRequestLogging: true
  })

  // 注册安全中间件
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"]
      }
    }
  })

  // 注册 CORS
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
  })

  // 注册压缩
  await app.register(compress, { global: true })

  // 注册 JWT
  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    app.log.warn('JWT_SECRET 未设置，使用开发默认密钥。生产环境请务必配置强密钥！')
  }
  await app.register(jwt, {
    secret: jwtSecret || 'your-secret-key',
    sign: {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  })

  // 注册 Swagger 文档
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Reticulum Blog API',
        description: 'Reticulum 博客后端 API 文档',
        version: '1.0.0',
        contact: {
          name: 'API Support',
          email: 'support@reticulum.com'
        }
      },
      servers: [
        { url: 'http://localhost:3000', description: '开发服务器' }
      ],
      tags: [
        { name: 'Health', description: '健康检查相关' },
        { name: 'Posts', description: '文章相关' },
        { name: 'Categories', description: '分类相关' },
        { name: 'Tags', description: '标签相关' },
        { name: 'Comments', description: '评论相关' },
        { name: 'Upload', description: '文件上传相关' },
        { name: 'Auth', description: '认证相关' },
        { name: 'RSS', description: 'RSS 订阅相关' }
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT'
          }
        }
      }
    }
  })

  await app.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    }
  })

  // 注册 multipart 文件上传插件
  await app.register(multipart, {
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
      files: 10 // 最多 10 个文件
    }
  })

  // 静态文件服务已由Nginx代理处理，Fastify不再直接提供静态文件服务
  // 如需启用资源代理，请在管理后台配置 resourceProxy.enabled = true
  // 并设置 resourceProxy.baseUrl 指向Nginx代理地址

  // 注册错误处理插件
  await app.register(import('./plugins/error-handler.js'))

  // 注册数据库插件
  await app.register(import('./plugins/database.js'))

  // 注册认证插件
  await app.register(import('./plugins/auth.js'))

  // 注册登录频率限制插件
  await app.register(import('./plugins/rate-limit.js'))

  // 注册请求统计插件
  await app.register(import('./plugins/request-stats.js'))

  // 自动加载插件
  await app.register(AutoLoad, {
    dir: join(__dirname, 'plugins'),
    options: {},
    ignorePattern: /error-handler|database|auth|rate-limit|request-stats/
  })

  // 自动加载路由
  await app.register(AutoLoad, {
    dir: join(__dirname, 'routes'),
    options: {}
  })

  return app
}

/**
 * 启动应用
 */
async function start(): Promise<void> {
  try {
    const app = await buildApp()
    const port = parseInt(process.env.PORT || '3000')
    const host = process.env.HOST || '0.0.0.0'

    await app.listen({ port, host })
    app.log.info(`Server listening on http://${host}:${port}`)
    app.log.info(`API Documentation: http://${host}:${port}/documentation`)

    // 优雅关闭处理
    const gracefulShutdown = async (signal: string) => {
      app.log.info(`Received ${signal}, starting graceful shutdown...`)
      try {
        await app.close()
        app.log.info('Server closed successfully')
        process.exit(0)
      } catch (err) {
        app.log.error({ err }, 'Error during graceful shutdown')
        process.exit(1)
      }
    }

    // 监听进程终止信号
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
    process.on('SIGINT', () => gracefulShutdown('SIGINT'))

    // Windows 平台特殊处理
    if (process.platform === 'win32') {
      process.on('SIGBREAK', () => gracefulShutdown('SIGBREAK'))
    }
  } catch (err) {
    console.error('Error starting server:', err)
    process.exit(1)
  }
}

// 直接运行时启动服务器
const isMainModule = import.meta.url === `file://${process.argv[1]}` ||
  import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}`
if (isMainModule) {
  start()
}
