import fp from 'fastify-plugin'
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { UnauthorizedError, ForbiddenError } from './error-handler.js'
import type { JwtPayload } from '../types/index.js'

async function authPlugin(fastify: FastifyInstance) {
  fastify.decorate('authenticate', async function (request: FastifyRequest, _reply: FastifyReply) {
    try {
      await request.jwtVerify()
    } catch {
      throw new UnauthorizedError('无效的认证令牌')
    }
  })

  fastify.decorate('requireAdmin', async function (request: FastifyRequest, _reply: FastifyReply) {
    try {
      await request.jwtVerify()
    } catch {
      throw new UnauthorizedError('无效的认证令牌')
    }

    const user = request.user as JwtPayload
    if (user.role !== 'admin') {
      throw new ForbiddenError('需要管理员权限')
    }
  })
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>
    requireAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void>
  }
}

export default fp(authPlugin, {
  name: 'auth'
})
