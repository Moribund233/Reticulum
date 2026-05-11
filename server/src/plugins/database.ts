import { FastifyInstance } from 'fastify'
import fp from 'fastify-plugin'
import { initDatabase, closeClient, isDatabaseInitialized, getClient } from '../db/index.js'
import { initializeDefaultConfigs } from '../services/configService.js'

/**
 * 数据库插件
 * 初始化数据库连接和表结构
 */
async function databasePlugin(fastify: FastifyInstance) {
  try {
    // 检查数据库是否已初始化
    const isInitialized = await isDatabaseInitialized()

    if (!isInitialized) {
      fastify.log.info('Initializing database...')

      // 初始化数据库表和种子数据
      // 如果缺少环境变量会抛出错误，阻止服务器启动
      await initDatabase()

      fastify.log.info('Database initialized successfully')
    } else {
      fastify.log.info('Database already initialized')
    }

    // 初始化系统默认配置（幂等：已存在的配置不会覆盖）
    await initializeDefaultConfigs()

    // 启用 WAL 模式提升并发写入性能
    try {
      const db = getClient()
      await db.execute('PRAGMA journal_mode=WAL')
    } catch (err) {
      fastify.log.warn({ err }, 'Failed to enable WAL mode, using default journal mode')
    }

    // 注册关闭钩子
    fastify.addHook('onClose', async () => {
      fastify.log.info('Closing database connection...')
      await closeClient()
    })
  } catch (error) {
    fastify.log.error(error, 'Database initialization failed')
    // 抛出错误阻止服务器启动
    throw error
  }
}

export default fp(databasePlugin, {
  name: 'database'
})
