import { FastifyInstance, FastifyError, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'

/**
 * 应用错误类
 */
export class AppError extends Error {
  public statusCode: number
  public code: string

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * 404 错误
 */
export class NotFoundError extends AppError {
  constructor(message: string = '资源不存在') {
    super(message, 404, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

/**
 * 400 错误
 */
export class BadRequestError extends AppError {
  constructor(message: string = '请求参数错误') {
    super(message, 400, 'BAD_REQUEST')
    this.name = 'BadRequestError'
  }
}

/**
 * 401 错误
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = '未授权访问') {
    super(message, 401, 'UNAUTHORIZED')
    this.name = 'UnauthorizedError'
  }
}

/**
 * 403 错误
 */
export class ForbiddenError extends AppError {
  constructor(message: string = '禁止访问') {
    super(message, 403, 'FORBIDDEN')
    this.name = 'ForbiddenError'
  }
}

/**
 * 409 错误
 */
export class ConflictError extends AppError {
  constructor(message: string = '资源冲突') {
    super(message, 409, 'CONFLICT')
    this.name = 'ConflictError'
  }
}

/**
 * 验证错误
 */
export class ValidationError extends AppError {
  public errors: Record<string, string>

  constructor(message: string = '验证失败', errors: Record<string, string> = {}) {
    super(message, 422, 'VALIDATION_ERROR')
    this.name = 'ValidationError'
    this.errors = errors
  }
}

/**
 * 错误响应结构
 */
interface ErrorResponse {
  success: false
  error: string
  code: string
  message?: string
  errors?: Record<string, string>
  stack?: string
  timestamp: string
}

/**
 * 错误处理插件
 */
async function errorHandlerPlugin(fastify: FastifyInstance) {
  // 设置错误处理程序
  fastify.setErrorHandler((error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    const timestamp = new Date().toISOString()

    // 记录错误日志
    request.log.error({
      err: error,
      req: {
        method: request.method,
        url: request.url,
        query: request.query,
        params: request.params,
        body: request.body,
        ip: request.ip
      }
    }, '请求处理出错')

    // 处理应用错误
    if (error instanceof AppError) {
      const response: ErrorResponse = {
        success: false,
        error: error.message,
        code: error.code,
        timestamp
      }

      // 验证错误包含详细错误信息
      if (error instanceof ValidationError) {
        response.errors = error.errors
      }

      // 开发环境显示堆栈
      if (process.env.NODE_ENV === 'development') {
        response.stack = error.stack
      }

      return reply.status(error.statusCode).send(response)
    }

    // 处理 Fastify 验证错误
    if (error.validation) {
      const response: ErrorResponse = {
        success: false,
        error: '请求参数验证失败',
        code: 'VALIDATION_ERROR',
        timestamp
      }

      // 提取验证错误详情
      if (error.validation) {
        const errors: Record<string, string> = {}
        error.validation.forEach((err, index) => {
          const field = err.instancePath?.replace('/', '') || `field_${index}`
          errors[field] = err.message || '验证失败'
        })
        response.errors = errors
      }

      return reply.status(400).send(response)
    }

    // 处理其他错误
    const statusCode = error.statusCode || 500
    const response: ErrorResponse = {
      success: false,
      error: statusCode >= 500 ? '服务器内部错误' : error.message,
      code: 'INTERNAL_ERROR',
      timestamp
    }

    // 开发环境显示详细错误
    if (process.env.NODE_ENV === 'development') {
      response.message = error.message
      response.stack = error.stack
    }

    return reply.status(statusCode).send(response)
  })

  // 设置 404 处理程序
  fastify.setNotFoundHandler((request: FastifyRequest, reply: FastifyReply) => {
    const timestamp = new Date().toISOString()

    request.log.warn({
      req: {
        method: request.method,
        url: request.url
      }
    }, '请求的资源不存在')

    return reply.status(404).send({
      success: false,
      error: '请求的资源不存在',
      code: 'NOT_FOUND',
      timestamp
    })
  })
}

export default fp(errorHandlerPlugin, {
  name: 'error-handler'
})
