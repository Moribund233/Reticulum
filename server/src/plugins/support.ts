import fp from 'fastify-plugin'
import { FastifyInstance, FastifyPluginOptions, FastifyReply } from 'fastify'

/**
 * 应用支持插件
 * 注册全局装饰器和工具函数
 * @param fastify Fastify 实例
 * @param opts 插件选项
 */
export default fp(async function (fastify: FastifyInstance, _opts: FastifyPluginOptions) {
  // 注册全局工具装饰器
  fastify.decorate('someSupport', function () {
    return 'hugs'
  })

  // 注册标准响应格式装饰器
  fastify.decorateReply('success', function <T>(this: FastifyReply, data: T, message?: string) {
    return this.send({
      success: true,
      data,
      message,
      timestamp: new Date().toISOString()
    })
  })

  fastify.decorateReply('error', function (this: FastifyReply, message: string, statusCode: number = 500) {
    this.statusCode = statusCode
    return this.send({
      success: false,
      error: message,
      timestamp: new Date().toISOString()
    })
  })
})

// 类型声明扩展
declare module 'fastify' {
  interface FastifyInstance {
    someSupport(): string
  }

  interface FastifyReply {
    success<T>(data: T, message?: string): FastifyReply
    error(message: string, statusCode?: number): FastifyReply
  }
}
