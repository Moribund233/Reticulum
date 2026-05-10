<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getRelatedPosts } from '@/api/posts'
import type { Post } from '@/types'
import { View, Calendar } from '@element-plus/icons-vue'

interface Props {
  slug: string
  limit?: number
}

const props = withDefaults(defineProps<Props>(), {
  limit: 5
})

const posts = ref<Post[]>([])
const loading = ref(false)

async function loadRelatedPosts() {
  loading.value = true
  try {
    const response = await getRelatedPosts(props.slug, props.limit)
    if (response.success && response.data) {
      posts.value = response.data
    }
  } catch (error) {
    console.error('Failed to load related posts:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadRelatedPosts()
})
</script>

<template>
  <div v-if="loading || posts.length > 0" class="related-posts">
    <h3 class="related-title">相关文章</h3>

    <div v-if="loading" class="related-skeleton">
      <el-skeleton :rows="3" animated />
    </div>

    <div v-else class="related-list">
      <router-link
        v-for="post in posts"
        :key="post.id"
        :to="`/post/${post.slug}`"
        class="related-item"
      >
        <div v-if="post.coverImage" class="related-image">
          <img :src="post.coverImage" :alt="post.title" loading="lazy" />
        </div>
        <div class="related-content">
          <h4 class="related-item-title">{{ post.title }}</h4>
          <p v-if="post.excerpt" class="related-excerpt">{{ post.excerpt }}</p>
          <div class="related-meta">
            <span class="meta-item">
              <el-icon><View /></el-icon>
              {{ post.viewCount }}
            </span>
            <span class="meta-item">
              <el-icon><Calendar /></el-icon>
              {{ new Date(post.createdAt).toLocaleDateString('zh-CN') }}
            </span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.related-posts {
  margin-top: 48px;
  padding-top: 32px;
  border-top: 1px solid var(--el-border-color-light, #e4e7ed);
}

.related-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 20px 0;
  color: var(--el-text-color-primary, #303133);
}

.related-list {
  display: grid;
  gap: 16px;
}

.related-item {
  display: flex;
  gap: 16px;
  padding: 16px;
  background: var(--el-bg-color, #fff);
  border: 1px solid var(--el-border-color-light, #e4e7ed);
  border-radius: 8px;
  text-decoration: none;
  transition: all 0.2s ease;
}

.related-item:hover {
  border-color: var(--el-color-primary, #409eff);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.related-image {
  flex-shrink: 0;
  width: 120px;
  height: 80px;
  border-radius: 4px;
  overflow: hidden;
}

.related-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.related-item:hover .related-image img {
  transform: scale(1.05);
}

.related-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.related-item-title {
  font-size: 1rem;
  font-weight: 500;
  margin: 0 0 8px 0;
  color: var(--el-text-color-primary, #303133);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.related-excerpt {
  font-size: 0.875rem;
  color: var(--el-text-color-secondary, #909399);
  margin: 0 0 12px 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.related-meta {
  display: flex;
  gap: 16px;
  margin-top: auto;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: var(--el-text-color-secondary, #909399);
}

.meta-item .el-icon {
  font-size: 14px;
}

@media (max-width: 768px) {
  .related-item {
    flex-direction: column;
    gap: 12px;
  }

  .related-image {
    width: 100%;
    height: 160px;
  }
}
</style>
