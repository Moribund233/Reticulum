<script setup lang="ts">
import { ArrowRight } from '@element-plus/icons-vue'
import type { Post } from '@/types'

interface Props {
  /** 文章数据 */
  post: Post
}

defineProps<Props>()

/**
 * 格式化日期
 * @param date - 日期字符串
 * @returns 格式化后的日期
 */
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('zh-CN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}
</script>

<template>
  <article class="featured-post animate-in">
    <img
      :src="post.coverImage || 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop'"
      :alt="post.title"
      class="featured-post-image"
    >
    <div class="featured-post-content">
      <div class="post-date">{{ formatDate(post.publishedAt) }}</div>
      <h2 class="featured-post-title">{{ post.title }}</h2>
      <p class="featured-post-excerpt">{{ post.excerpt }}</p>
      <router-link :to="`/post/${post.slug}`" class="btn-primary">
        阅读更多
        <el-icon><ArrowRight /></el-icon>
      </router-link>
    </div>
  </article>
</template>

<style scoped>
.featured-post {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  display: flex;
  transition: transform var(--transition-normal), box-shadow var(--transition-normal);
}

.featured-post:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}

.featured-post-image {
  width: 55%;
  min-height: 320px;
  object-fit: cover;
}

.featured-post-content {
  padding: var(--space-2xl);
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
}

.post-date {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-bottom: var(--space-sm);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.post-date::before {
  content: '';
  width: 4px;
  height: 4px;
  background: var(--primary-color);
  border-radius: 50%;
}

.featured-post-title {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.4;
  margin-bottom: var(--space-md);
  color: var(--text-primary);
}

.featured-post-excerpt {
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.7;
  margin-bottom: var(--space-lg);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-xl);
  background: var(--primary-color);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  text-decoration: none;
  width: fit-content;
  transition: all var(--transition-fast);
}

.btn-primary:hover {
  background: var(--primary-hover);
  transform: translateX(4px);
}

@media (max-width: 900px) {
  .featured-post {
    flex-direction: column;
  }

  .featured-post-image {
    width: 100%;
    min-height: 200px;
  }
}
</style>
