import type { FastifyReply, FastifyRequest } from 'fastify'
import type { CacheStore } from './cache.js'

export function withCache<T>(
  fn: (request: FastifyRequest, reply: FastifyReply) => Promise<T>,
  keyFn: (request: FastifyRequest) => string,
  ttl: number
) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const cache: CacheStore = (request as any).server.cache
    const cacheKey = keyFn(request)

    const cached = cache.get<string>(cacheKey)
    if (cached) {
      reply.header('X-Cache', 'hit')
      return JSON.parse(cached)
    }

    const result = await fn(request, reply)

    if (!reply.sent) {
      cache.set(cacheKey, JSON.stringify(result), ttl)
    }

    return result
  }
}
