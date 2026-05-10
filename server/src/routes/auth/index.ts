import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { users as usersRepo } from '../../db/repositories/index.js'
import { verifyPassword, hashPassword } from '../../db/index.js'
import type { ApiResponse, User } from '../../types/index.js'

export default async function (fastify: FastifyInstance) {
  /**
   * 用户登录
   * @route POST /auth/login
   */
  fastify.post('/login', {
    preHandler: [fastify.loginRateLimitMiddleware],
    schema: {
      tags: ['Auth'],
      summary: '用户登录',
      description: '使用用户名或邮箱登录，返回 JWT 令牌',
      body: {
        type: 'object',
        required: ['usernameOrEmail', 'password'],
        properties: {
          usernameOrEmail: { type: 'string', description: '用户名或邮箱' },
          password: { type: 'string', minLength: 1, description: '密码' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string' },
                user: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    username: { type: 'string' },
                    email: { type: 'string' },
                    displayName: { type: 'string' },
                    avatar: { type: 'string' },
                    role: { type: 'string' }
                  }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            remainingAttempts: { type: 'number' },
            timestamp: { type: 'string' }
          }
        },
        429: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            locked: { type: 'boolean' },
            remainingSeconds: { type: 'number' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as { usernameOrEmail: string; password: string }
    const { usernameOrEmail, password } = body

    if (!usernameOrEmail || !password) {
      // 记录登录失败
      const { remainingAttempts } = await fastify.recordLoginFailure(request)
      return reply.status(401).send({
        success: false,
        error: '用户名和密码不能为空',
        remainingAttempts,
        timestamp: new Date().toISOString()
      })
    }

    const user = await usersRepo.findByUsernameOrEmail(usernameOrEmail)

    if (!user) {
      // 记录登录失败
      const { remainingAttempts } = await fastify.recordLoginFailure(request)
      return reply.status(401).send({
        success: false,
        error: '用户名或密码错误',
        remainingAttempts,
        timestamp: new Date().toISOString()
      })
    }

    if (!user.isActive) {
      // 记录登录失败
      const { remainingAttempts } = await fastify.recordLoginFailure(request)
      return reply.status(401).send({
        success: false,
        error: '账户已被禁用',
        remainingAttempts,
        timestamp: new Date().toISOString()
      })
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash)
    if (!isValidPassword) {
      // 记录登录失败
      const { remainingAttempts } = await fastify.recordLoginFailure(request)
      return reply.status(401).send({
        success: false,
        error: '用户名或密码错误',
        remainingAttempts,
        timestamp: new Date().toISOString()
      })
    }

    // 登录成功，清除失败记录
    await fastify.recordLoginSuccess(request)

    const token = await reply.jwtSign({
      userId: user.id,
      username: user.username,
      role: user.role
    })

    return reply.send({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
          avatar: user.avatar,
          role: user.role
        }
      },
      timestamp: new Date().toISOString()
    })
  })

  /**
   * 获取当前用户信息
   * @route GET /auth/me
   */
  fastify.get('/me', {
    schema: {
      tags: ['Auth'],
      summary: '获取当前用户',
      description: '获取当前登录用户的信息',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                username: { type: 'string' },
                email: { type: 'string' },
                displayName: { type: 'string' },
                avatar: { type: 'string' },
                bio: { type: 'string' },
                role: { type: 'string' },
                createdAt: { type: 'string' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { userId } = request.user as { userId: string }
    const user = await usersRepo.findById(userId)

    if (!user) {
      return reply.status(404).send({
        success: false,
        error: '用户不存在',
        timestamp: new Date().toISOString()
      })
    }

    const response: ApiResponse<User> = {
      success: true,
      data: user,
      timestamp: new Date().toISOString()
    }

    return reply.send(response)
  })

  /**
   * 修改密码
   * @route POST /auth/change-password
   */
  fastify.post('/change-password', {
    schema: {
      tags: ['Auth'],
      summary: '修改密码',
      description: '修改当前登录用户的密码',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['oldPassword', 'newPassword'],
        properties: {
          oldPassword: { type: 'string', description: '旧密码' },
          newPassword: { type: 'string', minLength: 6, description: '新密码' }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            timestamp: { type: 'string' }
          }
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    },
    preHandler: [fastify.authenticate]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { oldPassword, newPassword } = request.body as { oldPassword: string; newPassword: string }
    const { userId } = request.user as { userId: string }

    const user = await usersRepo.findByUsernameOrEmail(
      (request.user as { username: string }).username
    )

    if (!user) {
      return reply.status(401).send({
        success: false,
        error: '用户不存在',
        timestamp: new Date().toISOString()
      })
    }

    const isValid = await verifyPassword(oldPassword, user.passwordHash)
    if (!isValid) {
      return reply.status(401).send({
        success: false,
        error: '旧密码错误',
        timestamp: new Date().toISOString()
      })
    }

    const passwordHash = await hashPassword(newPassword)
    await usersRepo.update(userId, { passwordHash })

    return reply.send({
      success: true,
      message: '密码修改成功',
      timestamp: new Date().toISOString()
    })
  })
}
