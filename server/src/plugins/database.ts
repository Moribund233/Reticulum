import { FastifyInstance } from 'fastify'
import fp from 'fastify-plugin'
import { initDatabase, closeClient, isDatabaseInitialized } from '../db/index.js'

/**
 * 数据库插件
 * 初始化数据库连接和表结构
 */
async function databasePlugin(fastify: FastifyInstance) {
  try {
    // 检查数据库是否已初始化
    const isInitialized = await isDatabaseInitialized()

    if (!isInitialized) {
      fastify.log.info('🗄️ 初始化数据库...')

      // 初始化数据库表和种子数据
      // 如果缺少环境变量会抛出错误，阻止服务器启动
      await initDatabase()

      fastify.log.info('✅ 数据库初始化完成')
    } else {
      fastify.log.info('🗄️ 数据库已初始化')
    }

    // 注册关闭钩子
    fastify.addHook('onClose', async () => {
      fastify.log.info('🔌 关闭数据库连接...')
      await closeClient()
    })
  } catch (error) {
    fastify.log.error(error, '数据库初始化失败')
    // 抛出错误阻止服务器启动
    throw error
  }
}

export default fp(databasePlugin, {
  name: 'database'
})
