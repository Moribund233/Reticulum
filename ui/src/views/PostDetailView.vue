<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Calendar, View, FolderOpened } from '@element-plus/icons-vue'
import AppNavbar from '@/components/AppNavbar.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import CommentSection from '@/components/CommentSection.vue'
import RelatedPosts from '@/components/RelatedPosts.vue'
import ShareButton from '@/components/ShareButton.vue'
import ReadingProgress from '@/components/ReadingProgress.vue'
import { getPostBySlug } from '@/api/posts'
import { usePostSEO } from '@/composables/useSEO'
import { useReadingProgress } from '@/composables/useReadingProgress'
import type { Post } from '@/types'

const route = useRoute()
const router = useRouter()

const post = ref<Post | null>(null)
const loading = ref(false)

// 阅读进度
const postId = computed(() => post.value?.id || '')
const { progress } = useReadingProgress(postId.value)

// 设置文章页 SEO
const postForSEO = computed(() => post.value ? {
  title: post.value.title,
  excerpt: post.value.excerpt,
  slug: post.value.slug,
  coverImage: post.value.coverImage,
  tags: post.value.tags
} : undefined)
usePostSEO(postForSEO)

/**
 * 加载文章详情
 */
async function loadPost() {
  const slug = route.params.slug as string
  if (!slug) return

  loading.value = true
  try {
    const res = await getPostBySlug(slug)
    if (res.success) {
      post.value = res.data
    }
  } catch (error) {
    console.error('加载文章失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 返回上一页
 */
function goBack() {
  router.back()
}

function formatDate(date: string | undefined): string {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

const shareUrl = computed(() => {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}/post/${post.value?.slug || ''}`
})

onMounted(() => {
  loadPost()
})
</script>

<template>
  <div class="post-detail">
    <!-- 阅读进度条 -->
    <ReadingProgress v-if="post" :progress="progress" />

    <AppNavbar />

    <main class="main-container">
      <!-- 返回按钮 -->
      <button class="back-btn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回
      </button>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="10" animated />
      </div>

      <!-- 文章内容 -->
      <article v-else-if="post" class="post-article">
        <!-- 文章头部 -->
        <header class="post-header">
          <h1 class="post-title">{{ post.title }}</h1>
          <div class="post-meta">
            <span class="meta-item">
              <el-icon><Calendar /></el-icon>
              {{ formatDate(post.publishedAt) }}
            </span>
            <span class="meta-item">
              <el-icon><View /></el-icon>
              {{ post.viewCount }} 阅读
            </span>
            <span v-if="post.category" class="meta-item category">
              {{ post.category.name }}
            </span>
          </div>
          <div v-if="post.series" class="post-series">
            <router-link :to="`/series/${post.series.slug}`" class="series-badge">
              <el-icon><FolderOpened /></el-icon>
              系列：{{ post.series.title }}
            </router-link>
          </div>
          <div v-if="post.tags && post.tags.length > 0" class="post-tags">
            <el-tag
              v-for="tag in post.tags"
              :key="tag.id"
              size="small"
              effect="plain"
            >
              {{ tag.name }}
            </el-tag>
          </div>
        </header>

        <!-- 封面图 -->
        <img
          v-if="post.coverImage"
          :src="post.coverImage"
          :alt="post.title"
          class="post-cover"
        >

        <!-- 文章内容 -->
        <MarkdownRenderer
          :content="post.content"
          :show-toc="true"
          class="post-content"
        />

        <!-- 分享按钮 -->
        <div class="post-actions">
          <ShareButton
            :title="post.title"
            :text="post.excerpt"
            :url="shareUrl"
          />
        </div>

        <!-- 相关文章 -->
        <RelatedPosts :slug="post.slug" :limit="5" />

        <!-- 评论区域 -->
        <CommentSection :post-id="String(post.id)" />
      </article>

      <!-- 文章不存在 -->
      <div v-else class="not-found">
        <el-empty description="文章不存在或已被删除" />
      </div>
    </main>
  </div>
</template>

<style scoped>
.post-detail {
  min-height: 100vh;
}

.main-container {
  max-width: 900px;
  margin: 0 auto;
  padding: var(--space-xl) var(--space-lg);
}

.back-btn {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
  color: var(--text-secondary);
  font-size: 0.9rem;
  cursor: pointer;
  transition: color var(--transition-fast);
  background: none;
  border: none;
  padding: 0;
}

.back-btn:hover {
  color: var(--primary-color);
}

.loading-container {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-article, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-sm);
}

.post-article {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-article, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.post-header {
  margin-bottom: var(--space-xl);
  padding-bottom: var(--space-xl);
  border-bottom: 1px solid var(--border-color);
}

.post-title {
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.4;
  margin-bottom: var(--space-md);
  color: var(--text-primary);
}

.post-meta {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  margin-bottom: var(--space-md);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.meta-item.category {
  color: var(--primary-color);
  font-weight: 500;
}

.post-series {
  margin-bottom: var(--space-sm);
}

.series-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-md);
  background: var(--primary-light);
  color: var(--primary-color);
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  font-weight: 500;
  text-decoration: none;
  transition: background var(--transition-fast);
}

.series-badge:hover {
  background: var(--primary-color);
  color: #fff;
}

.post-tags {
  display: flex;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.post-cover {
  width: 100%;
  max-height: 400px;
  object-fit: cover;
  border-radius: var(--radius-md);
  margin-bottom: var(--space-xl);
}

.post-content {
  margin-top: var(--space-xl);
}

.post-actions {
  display: flex;
  justify-content: center;
  margin: var(--space-2xl) 0;
  padding-top: var(--space-xl);
  border-top: 1px solid var(--border-color);
}

.not-found {
  padding: var(--space-2xl);
  text-align: center;
}

@media (max-width: 768px) {
  .post-title {
    font-size: 1.5rem;
  }

  .post-meta {
    flex-wrap: wrap;
    gap: var(--space-md);
  }

  .post-article {
    padding: var(--space-lg);
  }
}
</style>
