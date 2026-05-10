<script setup lang="ts">
import type { Post } from '@/types'

interface Props {
  /** 文章列表 */
  posts: Post[]
}

defineProps<Props>()

/**
 * 格式化日期
 * @param date - 日期字符串
 * @returns 格式化后的日期
 */
function formatDate(date: string | undefined): string {
  if (!date) return ''
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).toUpperCase()
}
</script>

<template>
  <aside class="sidebar-right">
    <div class="recent-posts">
      <h3 class="sidebar-title">最新文章</h3>

      <router-link
        v-for="post in posts"
        :key="post.id"
        :to="`/post/${post.slug}`"
        class="recent-post-item"
      >
        <img
          :src="post.coverImage || 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=120&h=120&fit=crop'"
          :alt="post.title"
          class="recent-post-thumb"
        >
        <div class="recent-post-info">
          <div class="recent-post-date">{{ formatDate(post.publishedAt) }}</div>
          <div class="recent-post-title">{{ post.title }}</div>
        </div>
      </router-link>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-right {
  position: sticky;
  top: 88px;
  height: fit-content;
}

.recent-posts {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.sidebar-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-md);
  padding-left: var(--space-sm);
}

.recent-post-item {
  display: flex;
  gap: var(--space-md);
  padding: var(--space-md) 0;
  border-bottom: 1px solid var(--border-color);
  text-decoration: none;
  transition: all var(--transition-fast);
}

.recent-post-item:last-child {
  border-bottom: none;
}

.recent-post-item:hover {
  background: var(--bg-secondary);
  margin: 0 calc(-1 * var(--space-lg));
  padding-left: var(--space-lg);
  padding-right: var(--space-lg);
}

.recent-post-thumb {
  width: 60px;
  height: 60px;
  border-radius: var(--radius-sm);
  object-fit: cover;
  flex-shrink: 0;
}

.recent-post-info {
  flex: 1;
  min-width: 0;
}

.recent-post-date {
  font-size: 0.75rem;
  color: var(--text-muted);
  margin-bottom: var(--space-xs);
}

.recent-post-title {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

@media (max-width: 900px) {
  .sidebar-right {
    position: static;
  }
}
</style>
