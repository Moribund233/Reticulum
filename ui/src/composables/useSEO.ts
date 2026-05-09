import { useHead } from '@vueuse/head'
import { computed, unref } from 'vue'
import type { MaybeRef, ComputedRef } from 'vue'
import { config } from '@/config'

/**
 * SEO 配置选项
 */
export interface SEOOptions {
  title?: MaybeRef<string> | ComputedRef<string | undefined>
  description?: MaybeRef<string> | ComputedRef<string | undefined>
  keywords?: MaybeRef<string[]> | ComputedRef<string[] | undefined>
  author?: MaybeRef<string> | ComputedRef<string | undefined>
  ogTitle?: MaybeRef<string> | ComputedRef<string | undefined>
  ogDescription?: MaybeRef<string> | ComputedRef<string | undefined>
  ogImage?: MaybeRef<string> | ComputedRef<string | undefined>
  ogUrl?: MaybeRef<string> | ComputedRef<string | undefined>
  twitterCard?: MaybeRef<'summary' | 'summary_large_image'> | ComputedRef<'summary' | 'summary_large_image' | undefined>
  canonical?: MaybeRef<string> | ComputedRef<string | undefined>
  noindex?: MaybeRef<boolean> | ComputedRef<boolean | undefined>
}

/**
 * 默认 SEO 配置
 */
const DEFAULT_SEO = {
  siteName: config.appTitle,
  description: config.appDescription,
  author: 'Reticulum',
  url: 'https://reticulum.com'
}

/**
 * 使用 SEO 组合式函数
 * @param options SEO 配置选项
 */
export function useSEO(options: SEOOptions = {}) {
  const {
    title,
    description,
    keywords,
    author,
    ogTitle,
    ogDescription,
    ogImage,
    ogUrl,
    twitterCard,
    canonical,
    noindex
  } = options

  // 计算页面标题
  const pageTitle = computed(() => {
    const t = unref(title)
    return t ? `${t} | ${DEFAULT_SEO.siteName}` : DEFAULT_SEO.siteName
  })

  // 计算描述
  const pageDescription = computed(() => {
    return unref(description) || DEFAULT_SEO.description
  })

  // 计算关键词
  const pageKeywords = computed(() => {
    const k = unref(keywords)
    return k?.join(', ') || '博客,技术,Vue3,Fastify'
  })

  // 计算作者
  const pageAuthor = computed(() => {
    return unref(author) || DEFAULT_SEO.author
  })

  // 计算 OG 标题
  const pageOgTitle = computed(() => {
    return unref(ogTitle) || unref(title) || DEFAULT_SEO.siteName
  })

  // 计算 OG 描述
  const pageOgDescription = computed(() => {
    return unref(ogDescription) || pageDescription.value
  })

  // 计算 OG 图片
  const pageOgImage = computed(() => {
    return unref(ogImage) || '/og-image.png'
  })

  // 计算 OG URL
  const pageOgUrl = computed(() => {
    return unref(ogUrl) || DEFAULT_SEO.url
  })

  // 计算 Twitter Card
  const pageTwitterCard = computed(() => {
    return unref(twitterCard) || 'summary'
  })

  // 计算 Canonical URL
  const pageCanonical = computed(() => {
    return unref(canonical) || DEFAULT_SEO.url
  })

  // 计算是否禁止索引
  const pageNoindex = computed(() => {
    return unref(noindex) || false
  })

  // 使用 useHead 设置元数据
  useHead({
    title: pageTitle,
    meta: [
      // 基础元数据
      { name: 'description', content: pageDescription },
      { name: 'keywords', content: pageKeywords },
      { name: 'author', content: pageAuthor },

      // Open Graph
      { property: 'og:title', content: pageOgTitle },
      { property: 'og:description', content: pageOgDescription },
      { property: 'og:image', content: pageOgImage },
      { property: 'og:url', content: pageOgUrl },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: DEFAULT_SEO.siteName },

      // Twitter Card
      { name: 'twitter:card', content: pageTwitterCard },
      { name: 'twitter:title', content: pageOgTitle },
      { name: 'twitter:description', content: pageOgDescription },
      { name: 'twitter:image', content: pageOgImage },

      // 机器人控制
      ...(pageNoindex.value
        ? [{ name: 'robots', content: 'noindex, nofollow' }]
        : [{ name: 'robots', content: 'index, follow' }])
    ],
    link: [
      // Canonical URL
      { rel: 'canonical', href: pageCanonical }
    ]
  })

  return {
    pageTitle,
    pageDescription,
    pageKeywords,
    pageAuthor,
    pageOgTitle,
    pageOgDescription,
    pageOgImage,
    pageOgUrl,
    pageTwitterCard,
    pageCanonical,
    pageNoindex
  }
}

/**
 * 设置首页 SEO
 */
export function useHomeSEO() {
  return useSEO({
    title: '首页',
    description: 'Reticulum Blog - 一个基于 Vue3 + Fastify 的现代化博客系统，分享技术文章、编程心得',
    keywords: ['博客', '技术', 'Vue3', 'Fastify', 'TypeScript', '前端开发', '后端开发']
  })
}

/**
 * 设置文章详情页 SEO
 * @param post 文章数据
 */
export function usePostSEO(post: ComputedRef<{
  title: string
  excerpt?: string
  slug: string
  coverImage?: string
  tags?: { name: string }[]
} | undefined>) {
  return useSEO({
    title: computed(() => post.value?.title),
    description: computed(() => post.value?.excerpt || ''),
    keywords: computed(() => post.value?.tags?.map(t => t.name) || []),
    ogTitle: computed(() => post.value?.title),
    ogDescription: computed(() => post.value?.excerpt || ''),
    ogImage: computed(() => post.value?.coverImage),
    ogUrl: computed(() => `https://reticulum.com/post/${post.value?.slug}`),
    twitterCard: 'summary_large_image',
    canonical: computed(() => `https://reticulum.com/post/${post.value?.slug}`)
  })
}

/**
 * 设置分类页 SEO
 * @param category 分类数据
 */
export function useCategorySEO(category: MaybeRef<{
  name: string
  description?: string
  slug: string
}>) {
  const categoryRef = computed(() => unref(category))

  return useSEO({
    title: computed(() => `分类：${categoryRef.value?.name}`),
    description: computed(() => categoryRef.value?.description || `浏览 ${categoryRef.value?.name} 分类下的所有文章`),
    keywords: computed(() => [categoryRef.value?.name || '']),
    ogTitle: computed(() => `分类：${categoryRef.value?.name}`),
    ogUrl: computed(() => `https://reticulum.com/category/${categoryRef.value?.slug}`),
    canonical: computed(() => `https://reticulum.com/category/${categoryRef.value?.slug}`)
  })
}

/**
 * 设置搜索页 SEO
 * @param query 搜索关键词
 */
export function useSearchSEO(query: MaybeRef<string>) {
  const queryRef = computed(() => unref(query))

  return useSEO({
    title: computed(() => (queryRef.value ? `搜索：${queryRef.value}` : '搜索')),
    description: computed(() =>
      queryRef.value
        ? `搜索 "${queryRef.value}" 的结果`
        : '搜索博客文章'
    ),
    keywords: computed(() => (queryRef.value ? [queryRef.value] : [])),
    ogTitle: computed(() => (queryRef.value ? `搜索：${queryRef.value}` : '搜索')),
    ogUrl: 'https://reticulum.com/search',
    canonical: 'https://reticulum.com/search',
    noindex: true // 搜索结果页不索引
  })
}

/**
 * 设置错误页 SEO
 * @param code 错误代码
 */
export function useErrorSEO(code: MaybeRef<number>) {
  const codeRef = computed(() => unref(code))

  const messages: Record<number, string> = {
    404: '页面未找到',
    500: '服务器错误',
    403: '访问被拒绝',
    401: '未授权'
  }

  return useSEO({
    title: computed(() => messages[codeRef.value] || '错误'),
    description: computed(() => `发生 ${codeRef.value} 错误`),
    noindex: true // 错误页不索引
  })
}
