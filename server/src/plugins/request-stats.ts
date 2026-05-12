import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'

/**
 * 请求统计追踪插件
 * 追踪请求数量、响应时间、错误统计
 */

// 统计数据结构
interface RequestStats {
  totalRequests: number
  totalResponseTime: number
  errorCount: number
  warnCount: number
  infoCount: number
  statusCodes: Record<number, number>
}

// 内存中的统计数据
const stats: RequestStats = {
  totalRequests: 0,
  totalResponseTime: 0,
  errorCount: 0,
  warnCount: 0,
  infoCount: 0,
  statusCodes: {}
}

/**
 * 获取当前统计数据
 * @returns 统计数据副本
 */
export function getRequestStats(): RequestStats {
  return { ...stats }
}

/**
 * 获取平均响应时间
 * @returns 平均响应时间（毫秒）
 */
export function getAverageResponseTime(): number {
  if (stats.totalRequests === 0) return 0
  return Math.round(stats.totalResponseTime / stats.totalRequests)
}

/**
 * 重置统计数据
 */
export function resetRequestStats(): void {
  stats.totalRequests = 0
  stats.totalResponseTime = 0
  stats.errorCount = 0
  stats.warnCount = 0
  stats.infoCount = 0
  stats.statusCodes = {}
}

/**
 * 记录请求完成
 * @param responseTime 响应时间（毫秒）
 * @param statusCode HTTP状态码
 */
function recordRequest(responseTime: number, statusCode: number): void {
  stats.totalRequests++
  stats.totalResponseTime += responseTime

  // 按状态码分类统计
  if (!stats.statusCodes[statusCode]) {
    stats.statusCodes[statusCode] = 0
  }
  stats.statusCodes[statusCode]++

  // 按状态码统计错误
  if (statusCode >= 500) {
    stats.errorCount++
  } else if (statusCode >= 400) {
    stats.warnCount++
  } else {
    stats.infoCount++
  }
}

/**
 * 请求统计插件
 * @param fastify Fastify实例
 */
async function requestStatsPlugin(fastify: FastifyInstance): Promise<void> {
  // 添加onResponse钩子来追踪所有请求
  fastify.addHook('onResponse', async (_request: FastifyRequest, reply: FastifyReply) => {
    const responseTime = reply.elapsedTime
    const statusCode = reply.statusCode
    recordRequest(responseTime, statusCode)
  })

  // 装饰Fastify实例
  fastify.decorate('getRequestStats', getRequestStats)
  fastify.decorate('getAverageResponseTime', getAverageResponseTime)
  fastify.decorate('resetRequestStats', resetRequestStats)
}

export default fp(requestStatsPlugin, { name: 'request-stats' })

// 类型声明
declare module 'fastify' {
  interface FastifyInstance {
    getRequestStats: typeof getRequestStats
    getAverageResponseTime: typeof getAverageResponseTime
    resetRequestStats: typeof resetRequestStats
  }
}
