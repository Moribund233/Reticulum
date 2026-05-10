import fp from 'fastify-plugin'
import { createCache, type CacheStore } from '../utils/cache.js'

declare module 'fastify' {
  interface FastifyInstance {
    cache: CacheStore
  }
}

export default fp(async (fastify) => {
  const cache = createCache(
    Number(process.env.CACHE_TTL) || 60_000,
    Number(process.env.CACHE_MAX_SIZE) || 200
  )

  fastify.decorate('cache', cache)
}, {
  name: 'cache',
  dependencies: []
})
