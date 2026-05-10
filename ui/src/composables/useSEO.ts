import { useHead } from '@vueuse/head'
import { computed, unref, type MaybeRef, type ComputedRef } from 'vue'

export interface SEOOptions {
  title?: MaybeRef<string> | ComputedRef<string | undefined>
  description?: MaybeRef<string> | ComputedRef<string | undefined>
  keywords?: MaybeRef<string[]> | ComputedRef<string[] | undefined>
  author?: MaybeRef<string> | ComputedRef<string | undefined>
  image?: MaybeRef<string> | ComputedRef<string | undefined>
  url?: MaybeRef<string> | ComputedRef<string | undefined>
  type?: MaybeRef<'website' | 'article'> | ComputedRef<'website' | 'article' | undefined>
  publishedTime?: MaybeRef<string> | ComputedRef<string | undefined>
  modifiedTime?: MaybeRef<string> | ComputedRef<string | undefined>
  tags?: MaybeRef<string[]> | ComputedRef<string[] | undefined>
  noindex?: MaybeRef<boolean> | ComputedRef<boolean>
}

const siteConfig = {
  name: 'Reticulum Blog',
  description: '一个基于 Vue3 + Fastify 的现代博客系统',
  url: import.meta.env.VITE_APP_URL || 'http://localhost:5173',
  author: 'Reticulum',
  twitterHandle: '@reticulum'
}

export function useSEO(options: SEOOptions = {}) {
  const {
    title,
    description,
    keywords,
    author,
    image,
    url,
    type = 'website',
    publishedTime,
    modifiedTime,
    tags,
    noindex = false
  } = options

  const pageTitle = computed(() => {
    const t = unref(title)
    return t ? `${t} | ${siteConfig.name}` : siteConfig.name
  })

  const pageDescription = computed(() => unref(description) || siteConfig.description)
  const pageImage = computed(() => unref(image) || `${siteConfig.url}/og-image.png`)
  const pageUrl = computed(() => {
    const u = unref(url)
    return u ? `${siteConfig.url}${u}` : siteConfig.url
  })
  const pageType = computed(() => unref(type))
  const pageKeywords = computed(() => {
    const k = unref(keywords) || []
    const t = unref(tags) || []
    return [...k, ...t].join(', ')
  })
  const pageAuthor = computed(() => unref(author) || siteConfig.author)
  const pageNoindex = computed(() => unref(noindex))

  useHead({
    title: pageTitle,
    meta: [
      // 基础 Meta
      { name: 'description', content: pageDescription },
      { name: 'keywords', content: pageKeywords },
      { name: 'author', content: pageAuthor },
      { name: 'robots', content: computed(() => pageNoindex.value ? 'noindex, nofollow' : 'index, follow') },

      // Open Graph
      { property: 'og:title', content: pageTitle },
      { property: 'og:description', content: pageDescription },
      { property: 'og:type', content: pageType },
      { property: 'og:url', content: pageUrl },
      { property: 'og:image', content: pageImage },
      { property: 'og:site_name', content: siteConfig.name },
      { property: 'og:locale', content: 'zh_CN' },

      // Twitter Card
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: pageTitle },
      { name: 'twitter:description', content: pageDescription },
      { name: 'twitter:image', content: pageImage },
      { name: 'twitter:site', content: siteConfig.twitterHandle },

      // 文章特定
      ...(unref(type) === 'article' ? [
        { property: 'article:author', content: pageAuthor },
        { property: 'article:published_time', content: computed(() => unref(publishedTime) || '') },
        { property: 'article:modified_time', content: computed(() => unref(modifiedTime) || '') },
        ...(unref(tags) || []).map(tag => ({ property: 'article:tag', content: tag }))
      ] : [])
    ],
    link: [
      { rel: 'canonical', href: pageUrl }
    ]
  })
}

export function useHomeSEO() {
  useSEO({
    title: '首页',
    description: siteConfig.description,
    type: 'website'
  })
}

export function usePostSEO(post: MaybeRef<{
  title: string
  excerpt?: string
  slug: string
  coverImage?: string
  tags?: { name: string }[]
  publishedAt?: string
  updatedAt?: string
} | undefined>) {
  const postData = computed(() => unref(post))

  useSEO({
    title: computed(() => postData.value?.title || '文章'),
    description: computed(() => postData.value?.excerpt || siteConfig.description),
    type: 'article',
    url: computed(() => postData.value ? `/post/${postData.value.slug}` : ''),
    image: computed(() => postData.value?.coverImage),
    tags: computed(() => postData.value?.tags?.map(t => t.name) || []),
    publishedTime: computed(() => postData.value?.publishedAt),
    modifiedTime: computed(() => postData.value?.updatedAt)
  })
}

export function useCategorySEO(category: MaybeRef<{
  name: string
  description?: string
  slug: string
} | undefined>) {
  const categoryData = computed(() => unref(category))

  useSEO({
    title: computed(() => categoryData.value?.name || '分类'),
    description: computed(() => categoryData.value?.description || `浏览 ${categoryData.value?.name || ''} 分类下的文章`),
    type: 'website',
    url: computed(() => categoryData.value ? `/category/${categoryData.value.slug}` : '')
  })
}

export function useTagSEO(tag: MaybeRef<{
  name: string
  slug: string
} | undefined>) {
  const tagData = computed(() => unref(tag))

  useSEO({
    title: computed(() => tagData.value?.name || '标签'),
    description: computed(() => `浏览 ${tagData.value?.name || ''} 标签下的文章`),
    type: 'website',
    url: computed(() => tagData.value ? `/tag/${tagData.value.slug}` : '')
  })
}

export function useSearchSEO(query: MaybeRef<string>) {
  const searchQuery = computed(() => unref(query))

  useSEO({
    title: computed(() => searchQuery.value ? `"${searchQuery.value}" 的搜索结果` : '搜索'),
    description: computed(() => searchQuery.value
      ? `搜索 "${searchQuery.value}" 的相关文章`
      : '搜索博客文章'),
    type: 'website',
    url: computed(() => searchQuery.value ? `/search?q=${encodeURIComponent(searchQuery.value)}` : '/search')
  })
}
