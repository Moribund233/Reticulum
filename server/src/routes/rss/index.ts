import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { posts as postsRepo } from '../../db/repositories/index.js'

/**
 * RSS 订阅路由
 * @param fastify Fastify 实例
 */
export default async function (fastify: FastifyInstance) {
  /**
   * 获取 RSS 订阅
   * @route GET /rss.xml
   */
  fastify.get('/', {
    schema: {
      tags: ['RSS'],
      summary: '获取 RSS 订阅',
      description: '获取博客文章的 RSS 2.0 订阅源',
      response: {
        200: {
          type: 'string',
          description: 'RSS XML 内容'
        }
      }
    }
  }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const cached = fastify.cache.get<string>('rss:xml')
    if (cached) {
      reply.header('Content-Type', 'application/xml; charset=utf-8')
      return reply.send(cached)
    }

    const siteUrl = process.env.SITE_URL || 'http://localhost:3000'
    const siteName = process.env.SITE_NAME || 'Reticulum Blog'
    const siteDescription = process.env.SITE_DESCRIPTION || '一个基于 Vue3 + Fastify 的个人博客'

    // 获取最新的 20 篇文章
    const result = await postsRepo.findAll(1, 20, { status: 'published' })

    // 生成 RSS XML
    const rssItems = result.data.map((post) => {
      const postUrl = `${siteUrl}/post/${post.slug}`
      const pubDate = post.publishedAt
        ? new Date(post.publishedAt).toUTCString()
        : new Date(post.createdAt).toUTCString()

      return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${post.excerpt || ''}]]></description>
      ${post.category ? `<category>${post.category.name}</category>` : ''}
      <author>${post.author.email || 'noreply@example.com'} (${post.author.name})</author>
    </item>`
    }).join('')

    const lastBuildDate = result.data.length > 0
      ? new Date(result.data[0].createdAt).toUTCString()
      : new Date().toUTCString()

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${siteName}</title>
    <link>${siteUrl}</link>
    <description>${siteDescription}</description>
    <language>zh-CN</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${rssItems}
  </channel>
</rss>`

    fastify.cache.set('rss:xml', rssXml, 600_000)

    reply.header('Content-Type', 'application/xml; charset=utf-8')
    return reply.send(rssXml)
  })
}
