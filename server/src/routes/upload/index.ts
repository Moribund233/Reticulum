import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import {
  handleUpload,
  getImages,
  deleteImage,
  syncFilesystemWithDB,
  isValidFilename
} from '../../services/uploadService.js'
import { getUploadConfig } from '../../services/configService.js'
import { images } from '../../db/repositories/index.js'
import type { MultipartFile } from '@fastify/multipart'
import type { UploadedImage } from '../../types/index.js'

/**
 * 上传路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取上传配置
   * @route GET /api/upload/config
   */
  fastify.get('/config', {
    schema: {
      tags: ['Upload'],
      summary: '获取上传配置',
      description: '获取当前上传配置，包括允许的文件类型、大小限制等',
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                allowedTypes: { type: 'array', items: { type: 'string' } },
                maxFileSizeMB: { type: 'number' },
                defaultImageUrl: { type: 'string' },
                imageBaseUrl: { type: 'string' },
                enableLocalStorage: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const config = await getUploadConfig()
      return reply.send({
        success: true,
        data: config,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get upload config error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取配置失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 上传图片
   * @route POST /api/upload/image
   */
  fastify.post('/image', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '上传图片',
      description: '上传图片文件，支持配置的类型，大小限制从配置读取。可通过 query 参数 postId 关联文章。注意：需要启用资源代理才能使用本地上传功能',
      consumes: ['multipart/form-data'],
      querystring: {
        type: 'object',
        properties: {
          postId: { type: 'string', description: '关联的文章ID（可选）' }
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
                id: { type: 'string' },
                url: { type: 'string', description: '图片访问 URL' },
                filename: { type: 'string', description: '文件名' },
                originalName: { type: 'string', description: '原始文件名' },
                sizeBytes: { type: 'number', description: '文件大小（字节）' },
                mimeType: { type: 'string', description: '文件类型' },
                postId: { type: 'string', description: '关联的文章ID' },
                createdAt: { type: 'string' }
              }
            },
            timestamp: { type: 'string' }
          }
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        },
        403: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        },
        413: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const config = await getUploadConfig()

      // 检查是否启用了资源代理
      if (!config.resourceProxy.enabled) {
        return reply.status(403).send({
          success: false,
          error: '本地上传功能已禁用，请先配置资源代理',
          timestamp: new Date().toISOString()
        })
      }

      const { postId } = request.query as { postId?: string }

      const data = await request.file({
        limits: {
          fileSize: config.maxFileSizeMB * 1024 * 1024
        }
      })

      if (!data) {
        return reply.status(400).send({
          success: false,
          error: '未找到上传的文件',
          timestamp: new Date().toISOString()
        })
      }

      const baseUrl = config.resourceProxy.baseUrl || process.env.APP_URL || `${request.protocol}://${request.hostname}`
      const result = await handleUpload(data as MultipartFile, { baseUrl, postId })

      if (!result.success) {
        return reply.status(400).send({
          success: false,
          error: result.error,
          timestamp: new Date().toISOString()
        })
      }

      return reply.send({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Upload error: ' + String(error))

      // 检查是否是文件大小超限错误
      if ((error as Error).message?.includes('limit')) {
        const config = await getUploadConfig()
        return reply.status(413).send({
          success: false,
          error: `文件大小超过限制（最大 ${config.maxFileSizeMB}MB）`,
          timestamp: new Date().toISOString()
        })
      }

      return reply.status(500).send({
        success: false,
        error: '上传失败，请稍后重试',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 批量上传图片
   * @route POST /api/upload/images
   */
  fastify.post('/images', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '批量上传图片',
      description: '批量上传多个图片文件。注意：需要启用资源代理才能使用本地上传功能',
      consumes: ['multipart/form-data'],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  url: { type: 'string' },
                  filename: { type: 'string' },
                  originalName: { type: 'string' },
                  sizeBytes: { type: 'number' },
                  mimeType: { type: 'string' },
                  createdAt: { type: 'string' }
                }
              }
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  filename: { type: 'string' },
                  error: { type: 'string' }
                }
              }
            },
            timestamp: { type: 'string' }
          }
        },
        403: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const config = await getUploadConfig()

      // 检查是否启用了资源代理
      if (!config.resourceProxy.enabled) {
        return reply.status(403).send({
          success: false,
          error: '本地上传功能已禁用，请先配置资源代理',
          timestamp: new Date().toISOString()
        })
      }

      const baseUrl = config.resourceProxy.baseUrl || process.env.APP_URL || `${request.protocol}://${request.hostname}`

      const parts = request.files({
        limits: {
          fileSize: config.maxFileSizeMB * 1024 * 1024
        }
      })

      const uploadedImages: UploadedImage[] = []
      const errors: Array<{ filename: string; error: string }> = []

      for await (const part of parts) {
        try {
          const result = await handleUpload(part as MultipartFile, { baseUrl })
          if (result.success && result.data) {
            uploadedImages.push(result.data)
          } else {
            errors.push({
              filename: part.filename,
              error: result.error || '上传失败'
            })
          }
        } catch (error) {
          errors.push({
            filename: part.filename,
            error: error instanceof Error ? error.message : '上传失败'
          })
        }
      }

      return reply.send({
        success: true,
        data: uploadedImages,
        errors: errors.length > 0 ? errors : undefined,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Batch upload error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '批量上传失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 获取已上传图片列表
   * @route GET /api/upload/images
   */
  fastify.get('/images', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '获取已上传图片列表',
      description: '获取所有已上传的图片列表（先同步文件系统与数据库）',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', default: 1 },
          pageSize: { type: 'number', default: 20 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  filename: { type: 'string' },
                  originalName: { type: 'string' },
                  mimeType: { type: 'string' },
                  sizeBytes: { type: 'number' },
                  url: { type: 'string' },
                  createdAt: { type: 'string' }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'number' },
                pageSize: { type: 'number' },
                total: { type: 'number' },
                totalPages: { type: 'number' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { page = 1, pageSize = 20 } = request.query as { page?: number; pageSize?: number }

      const result = await getImages(page, pageSize)

      return reply.send({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get images error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取图片列表失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 删除图片
   * @route DELETE /api/upload/image/:filename
   */
  fastify.delete('/image/:filename', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '删除图片',
      description: '删除指定文件名的图片（文件+数据库记录）',
      params: {
        type: 'object',
        properties: {
          filename: { type: 'string' }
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
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { filename } = request.params as { filename: string }

      if (!isValidFilename(filename)) {
        return reply.status(400).send({
          success: false,
          error: '无效的文件名',
          timestamp: new Date().toISOString()
        })
      }

      const success = await deleteImage(filename)

      if (!success) {
        return reply.status(400).send({
          success: false,
          error: '删除失败，文件可能不存在',
          timestamp: new Date().toISOString()
        })
      }

      return reply.send({
        success: true,
        message: '删除成功',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Delete image error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '删除失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 手动触发文件系统与数据库同步
   * @route POST /api/upload/sync
   */
  fastify.post('/sync', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '同步文件系统与数据库',
      description: '手动触发文件系统与数据库的同步',
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                added: { type: 'number', description: '新增到数据库的记录数' },
                removed: { type: 'number', description: '从数据库删除的记录数' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      const result = await syncFilesystemWithDB()

      return reply.send({
        success: true,
        data: result,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Sync error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '同步失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 获取孤儿图片列表（未关联文章的图片）
   * @route GET /api/upload/orphans
   */
  fastify.get('/orphans', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '获取孤儿图片列表',
      description: '获取未关联文章的图片列表（post_id 为 NULL）',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'number', default: 1 },
          pageSize: { type: 'number', default: 20 }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  filename: { type: 'string' },
                  originalName: { type: 'string' },
                  mimeType: { type: 'string' },
                  sizeBytes: { type: 'number' },
                  url: { type: 'string' },
                  createdAt: { type: 'string' }
                }
              }
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'number' },
                pageSize: { type: 'number' },
                total: { type: 'number' },
                totalPages: { type: 'number' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { page = 1, pageSize = 20 } = request.query as { page?: number; pageSize?: number }

      const result = await images.findOrphans(page, pageSize)

      return reply.send({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Get orphan images error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '获取孤儿图片列表失败',
        timestamp: new Date().toISOString()
      })
    }
  })

  /**
   * 清理孤儿图片（删除未关联文章的图片）
   * @route DELETE /api/upload/orphans
   */
  fastify.delete('/orphans', {
    preHandler: [fastify.requireAdmin],
    schema: {
      tags: ['Upload'],
      summary: '清理孤儿图片',
      description: '删除所有未关联文章的图片（文件+数据库记录）',
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                deleted: { type: 'number', description: '删除的图片数量' },
                freedSpace: { type: 'number', description: '释放的空间（字节）' }
              }
            },
            timestamp: { type: 'string' }
          }
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      // 获取所有孤儿图片
      const orphanResult = await images.findOrphans(1, 10000)
      const orphans = orphanResult.data

      let deleted = 0
      let freedSpace = 0

      // 逐个删除
      for (const image of orphans) {
        try {
          const success = await deleteImage(image.filename)
          if (success) {
            deleted++
            freedSpace += image.sizeBytes
          }
        } catch (error) {
          fastify.log.error(`Delete orphan image ${image.filename} error: ` + String(error))
        }
      }

      return reply.send({
        success: true,
        data: { deleted, freedSpace },
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      fastify.log.error('Clean orphan images error: ' + String(error))
      return reply.status(500).send({
        success: false,
        error: '清理孤儿图片失败',
        timestamp: new Date().toISOString()
      })
    }
  })
}
