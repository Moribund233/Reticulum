import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { getClient } from '../../db/index.js'

/**
 * 数据导出路由
 * 支持导出为 JSON 和 Markdown 格式
 */

export default async function exportRoutes(
  fastify: FastifyInstance,
  _opts: FastifyPluginOptions
): Promise<void> {

  /**
   * 导出所有数据为 JSON
   * GET /api/admin/export/json
   */
  fastify.get('/json', {
    preHandler: [fastify.authenticate, fastify.requireAdmin],
    schema: {
      description: '导出所有数据为 JSON 格式',
      tags: ['admin', 'export'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                posts: { type: 'array' },
                categories: { type: 'array' },
                tags: { type: 'array' },
                comments: { type: 'array' },
                exportedAt: { type: 'string' }
              }
            }
          }
        },
        500: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (_request, reply) => {
    const db = getClient()

    try {
      // 导出文章
      const postsResult = await db.execute({
        sql: `
          SELECT
            p.id, p.title, p.slug, p.excerpt, p.content, p.cover_image,
            p.status, p.view_count, p.like_count, p.created_at, p.updated_at, p.published_at,
            c.name as category_name, c.slug as category_slug,
            u.username as author_username, u.display_name as author_name,
            GROUP_CONCAT(t.name) as tags
          FROM posts p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN users u ON p.author_id = u.id
          LEFT JOIN post_tags pt ON p.id = pt.post_id
          LEFT JOIN tags t ON pt.tag_id = t.id
          GROUP BY p.id
          ORDER BY p.created_at DESC
        `
      })

      const posts = postsResult.rows.map(row => ({
        id: String(row.id),
        title: String(row.title),
        slug: String(row.slug),
        excerpt: row.excerpt ? String(row.excerpt) : undefined,
        content: String(row.content),
        coverImage: row.cover_image ? String(row.cover_image) : undefined,
        status: String(row.status),
        viewCount: Number(row.view_count),
        likeCount: Number(row.like_count),
        createdAt: String(row.created_at),
        updatedAt: row.updated_at ? String(row.updated_at) : undefined,
        publishedAt: row.published_at ? String(row.published_at) : undefined,
        category: row.category_name ? {
          name: String(row.category_name),
          slug: String(row.category_slug)
        } : undefined,
        author: {
          username: String(row.author_username),
          name: String(row.author_name || row.author_username)
        },
        tags: row.tags ? String(row.tags).split(',').filter(Boolean) : []
      }))

      // 导出分类
      const categoriesResult = await db.execute({
        sql: `
          SELECT c.*, COUNT(p.id) as post_count
          FROM categories c
          LEFT JOIN posts p ON c.id = p.category_id
          GROUP BY c.id
          ORDER BY c.name
        `
      })

      const categories = categoriesResult.rows.map(row => ({
        id: String(row.id),
        name: String(row.name),
        slug: String(row.slug),
        description: row.description ? String(row.description) : undefined,
        postCount: Number(row.post_count),
        createdAt: String(row.created_at)
      }))

      // 导出标签
      const tagsResult = await db.execute({
        sql: `
          SELECT t.*, COUNT(pt.post_id) as post_count
          FROM tags t
          LEFT JOIN post_tags pt ON t.id = pt.tag_id
          GROUP BY t.id
          ORDER BY t.name
        `
      })

      const tags = tagsResult.rows.map(row => ({
        id: String(row.id),
        name: String(row.name),
        slug: String(row.slug),
        postCount: Number(row.post_count),
        createdAt: String(row.created_at)
      }))

      // 导出评论
      const commentsResult = await db.execute({
        sql: `
          SELECT
            c.*, p.title as post_title, p.slug as post_slug
          FROM comments c
          JOIN posts p ON c.post_id = p.id
          ORDER BY c.created_at DESC
        `
      })

      const comments = commentsResult.rows.map(row => ({
        id: String(row.id),
        postId: String(row.post_id),
        postTitle: String(row.post_title),
        postSlug: String(row.post_slug),
        parentId: row.parent_id ? String(row.parent_id) : undefined,
        authorName: String(row.author_name),
        authorEmail: String(row.author_email),
        authorWebsite: row.author_website ? String(row.author_website) : undefined,
        content: String(row.content),
        isApproved: Boolean(row.is_approved),
        createdAt: String(row.created_at)
      }))

      const exportData = {
        posts,
        categories,
        tags,
        comments,
        exportedAt: new Date().toISOString()
      }

      return {
        success: true,
        data: exportData
      }
    } catch (error) {
      fastify.log.error(error)
      return reply.status(500).send({
        success: false,
        error: '导出数据失败'
      })
    }
  })

  /**
   * 导出文章为 Markdown 格式（打包下载）
   * GET /api/admin/export/markdown
   */
  fastify.get('/markdown', {
    preHandler: [fastify.authenticate, fastify.requireAdmin],
    schema: {
      description: '导出文章为 Markdown 格式（ZIP 压缩包）',
      tags: ['admin', 'export'],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['all', 'published', 'draft'],
            default: 'all'
          }
        }
      },
      response: {
        200: {
          description: 'Markdown 文件流'
        },
        500: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const db = getClient()
    const { status = 'all' } = request.query as { status?: 'all' | 'published' | 'draft' }

    try {
      let sql = `
        SELECT
          p.id, p.title, p.slug, p.excerpt, p.content, p.cover_image,
          p.status, p.created_at, p.updated_at, p.published_at,
          c.name as category_name,
          u.display_name as author_name,
          GROUP_CONCAT(t.name) as tags
        FROM posts p
        LEFT JOIN categories c ON p.category_id = c.id
        LEFT JOIN users u ON p.author_id = u.id
        LEFT JOIN post_tags pt ON p.id = pt.post_id
        LEFT JOIN tags t ON pt.tag_id = t.id
      `

      const params: string[] = []
      if (status !== 'all') {
        sql += ' WHERE p.status = ?'
        params.push(status)
      }

      sql += ' GROUP BY p.id ORDER BY p.created_at DESC'

      const postsResult = await db.execute({ sql, args: params })

      // 生成 markdown 内容数组
      const markdownFiles = postsResult.rows.map(row => {
        const tags = row.tags ? String(row.tags).split(',').filter(Boolean) : []
        const frontmatter = [
          '---',
          `title: ${row.title}`,
          `slug: ${row.slug}`,
          `status: ${row.status}`,
          `author: ${row.author_name || 'Anonymous'}`,
          row.category_name ? `category: ${row.category_name}` : null,
          tags.length > 0 ? `tags: [${tags.join(', ')}]` : null,
          `created_at: ${row.created_at}`,
          row.published_at ? `published_at: ${row.published_at}` : null,
          '---',
          ''
        ].filter(Boolean).join('\n')

        const excerpt = row.excerpt ? `> ${row.excerpt}\n\n` : ''
        const content = String(row.content)

        return {
          filename: `${row.slug}.md`,
          content: frontmatter + excerpt + content
        }
      })

      // 如果只有一篇文章，直接返回 markdown 内容
      if (markdownFiles.length === 1) {
        reply.header('Content-Type', 'text/markdown; charset=utf-8')
        reply.header('Content-Disposition', `attachment; filename="${markdownFiles[0].filename}"`)
        return markdownFiles[0].content
      }

      // 多篇文章，创建一个简单的索引文件 + 所有文章
      let combinedContent = '# Reticulum Blog Export\n\n'
      combinedContent += `Exported: ${new Date().toISOString()}\n\n`
      combinedContent += `Total posts: ${markdownFiles.length}\n\n`
      combinedContent += '## Posts\n\n'

      for (const file of markdownFiles) {
        combinedContent += `- [${file.filename.replace('.md', '')}](${file.filename})\n`
      }

      combinedContent += '\n---\n\n'

      for (const file of markdownFiles) {
        combinedContent += `\n# ${file.filename}\n\n`
        combinedContent += file.content
        combinedContent += '\n\n---\n\n'
      }

      reply.header('Content-Type', 'text/markdown; charset=utf-8')
      reply.header('Content-Disposition', `attachment; filename="reticulum-export-${Date.now()}.md"`)
      return combinedContent

    } catch (error) {
      fastify.log.error(error)
      return reply.status(500).send({
        success: false,
        error: '导出 Markdown 失败'
      })
    }
  })

  /**
   * 导出单篇文章为 Markdown
   * GET /api/admin/export/markdown/:id
   */
  fastify.get('/markdown/:id', {
    preHandler: [fastify.authenticate, fastify.requireAdmin],
    schema: {
      description: '导出单篇文章为 Markdown',
      tags: ['admin', 'export'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' }
        }
      },
      response: {
        200: {
          description: 'Markdown 文件'
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        },
        500: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            error: { type: 'string' }
          }
        }
      }
    }
  }, async (request, reply) => {
    const db = getClient()
    const { id } = request.params as { id: string }

    try {
      const result = await db.execute({
        sql: `
          SELECT
            p.id, p.title, p.slug, p.excerpt, p.content, p.cover_image,
            p.status, p.created_at, p.updated_at, p.published_at,
            c.name as category_name,
            u.display_name as author_name,
            GROUP_CONCAT(t.name) as tags
          FROM posts p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN users u ON p.author_id = u.id
          LEFT JOIN post_tags pt ON p.id = pt.post_id
          LEFT JOIN tags t ON pt.tag_id = t.id
          WHERE p.id = ?
          GROUP BY p.id
        `,
        args: [id]
      })

      if (result.rows.length === 0) {
        return reply.status(404).send({
          success: false,
          error: '文章不存在'
        })
      }

      const row = result.rows[0]
      const tags = row.tags ? String(row.tags).split(',').filter(Boolean) : []

      const frontmatter = [
        '---',
        `title: ${row.title}`,
        `slug: ${row.slug}`,
        `status: ${row.status}`,
        `author: ${row.author_name || 'Anonymous'}`,
        row.category_name ? `category: ${row.category_name}` : null,
        tags.length > 0 ? `tags: [${tags.join(', ')}]` : null,
        `created_at: ${row.created_at}`,
        row.published_at ? `published_at: ${row.published_at}` : null,
        '---',
        ''
      ].filter(Boolean).join('\n')

      const excerpt = row.excerpt ? `> ${row.excerpt}\n\n` : ''
      const content = String(row.content)
      const markdown = frontmatter + excerpt + content

      reply.header('Content-Type', 'text/markdown; charset=utf-8')
      reply.header('Content-Disposition', `attachment; filename="${row.slug}.md"`)
      return markdown

    } catch (error) {
      fastify.log.error(error)
      return reply.status(500).send({
        success: false,
        error: '导出失败'
      })
    }
  })
}
