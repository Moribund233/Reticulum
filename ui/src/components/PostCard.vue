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
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).toUpperCase()
}
</script>

<template>
  <article class="post-card animate-in">
    <img
      :src="post.coverImage || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop'"
      :alt="post.title"
      class="post-card-image"
    >
    <div class="post-card-content">
      <div class="post-meta">
        <span class="post-date">{{ formatDate(post.publishedAt) }}</span>
        <span v-if="post.category" class="post-category">{{ post.category.name }}</span>
      </div>
      <h3 class="post-card-title">{{ post.title }}</h3>
      <p class="post-card-excerpt">{{ post.excerpt }}</p>
      <div class="post-card-footer">
        <router-link :to="`/post/${post.slug}`" class="read-more">
          阅读更多
          <el-icon><ArrowRight /></el-icon>
        </router-link>
      </div>
    </div>
  </article>
</template>

<style scoped>
.post-card {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  display: flex;
  transition: all var(--transition-normal);
}

.post-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.post-card-image {
  width: 240px;
  min-height: 180px;
  object-fit: cover;
  flex-shrink: 0;
}

.post-card-content {
  padding: var(--space-lg);
  flex: 1;
  display: flex;
  flex-direction: column;
}

.post-meta {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-sm);
  font-size: 0.85rem;
}

.post-category {
  color: var(--primary-color);
  font-weight: 600;
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 0.05em;
}

.post-date {
  color: var(--text-muted);
}

.post-card-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: var(--space-sm);
  line-height: 1.4;
}

.post-card-excerpt {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.6;
  margin-bottom: var(--space-md);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.post-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.read-more {
  color: var(--text-muted);
  font-size: 0.85rem;
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  transition: color var(--transition-fast);
}

.read-more:hover {
  color: var(--primary-color);
}

@media (max-width: 640px) {
  .post-card {
    flex-direction: column;
  }

  .post-card-image {
    width: 100%;
    height: 180px;
  }
}
</style>
