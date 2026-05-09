import fp from 'fastify-plugin'
import sensible from '@fastify/sensible'
import { FastifyInstance } from 'fastify'

/**
 * Sensible 插件 - 提供实用的 HTTP 错误处理工具
 * @param fastify Fastify 实例
 */
export default fp(async function (fastify: FastifyInstance) {
  await fastify.register(sensible)
})
