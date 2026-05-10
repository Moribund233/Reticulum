import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'
import { loginRateLimits } from '../db/repositories/index.js'

/**
 * 登录频率限制插件
 * 提供 IP 级别的登录频率限制功能
 */

/**
 * 从请求中获取客户端真实 IP 地址
 * 优先级: X-Forwarded-For → X-Real-IP → request.ip → socket.remoteAddress
 * @param request Fastify 请求对象
 * @returns IP 地址
 */
function getClientIP(request: FastifyRequest): string {
  // 首先检查 X-Forwarded-For 头（可能包含多个 IP，取第一个）
  const forwardedFor = request.headers['x-forwarded-for']
  if (forwardedFor) {
    const ips = String(forwardedFor).split(',').map(ip => ip.trim())
    if (ips.length > 0 && ips[0]) {
      return ips[0]
    }
  }

  // 检查 X-Real-IP 头
  const realIP = request.headers['x-real-ip']
  if (realIP) {
    return String(realIP)
  }

  // 使用 Fastify 提供的 IP
  if (request.ip) {
    return request.ip
  }

  // 最后回退到 socket 的 remoteAddress
  return request.socket.remoteAddress || 'unknown'
}

/**
 * 登录频率限制中间件
 * 检查 IP 是否被锁定，如果被锁定则返回 429 错误
 */
async function loginRateLimitMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const ip = getClientIP(request)

  // 检查 IP 是否被锁定
  const { locked, remainingSeconds } = await loginRateLimits.checkIPLocked(ip)

  if (locked) {
    return reply.status(429).send({
      success: false,
      error: `登录尝试次数过多，请 ${Math.ceil(remainingSeconds / 60)} 分钟后再试`,
      locked: true,
      remainingSeconds,
      timestamp: new Date().toISOString()
    })
  }
}

/**
 * 记录登录失败
 * 在登录验证失败时调用
 * @param request Fastify 请求对象
 * @returns 更新后的记录和剩余尝试次数
 */
async function recordLoginFailure(request: FastifyRequest): Promise<{
  record: import('../types/index.js').LoginRateLimit
  remainingAttempts: number
}> {
  const ip = getClientIP(request)
  const record = await loginRateLimits.upsertLoginFailure(ip)
  const remainingAttempts = Math.max(0, loginRateLimits.MAX_FAILED_ATTEMPTS - record.failedAttempts)

  return { record, remainingAttempts }
}

/**
 * 记录登录成功
 * 在登录验证成功时调用，清除该 IP 的失败记录
 * @param request Fastify 请求对象
 */
async function recordLoginSuccess(request: FastifyRequest): Promise<void> {
  const ip = getClientIP(request)
  await loginRateLimits.resetLoginFailures(ip)
}

/**
 * 注册登录频率限制插件
 * @param fastify Fastify 实例
 */
async function rateLimitPlugin(fastify: FastifyInstance): Promise<void> {
  // 将方法和工具函数添加到 Fastify 实例
  fastify.decorate('loginRateLimitMiddleware', loginRateLimitMiddleware)
  fastify.decorate('recordLoginFailure', recordLoginFailure)
  fastify.decorate('recordLoginSuccess', recordLoginSuccess)
  fastify.decorate('getClientIP', getClientIP)
}

export default fp(rateLimitPlugin, { name: 'rate-limit' })

// 导出类型声明
declare module 'fastify' {
  interface FastifyInstance {
    loginRateLimitMiddleware: typeof loginRateLimitMiddleware
    recordLoginFailure: typeof recordLoginFailure
    recordLoginSuccess: typeof recordLoginSuccess
    getClientIP: typeof getClientIP
  }
}
