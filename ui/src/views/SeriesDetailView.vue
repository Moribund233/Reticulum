<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import AppNavbar from '@/components/AppNavbar.vue'
import PostCard from '@/components/PostCard.vue'
import { getSeriesBySlug } from '@/api/series'
import type { SeriesDetail } from '@/types'

const route = useRoute()
const router = useRouter()

const series = ref<SeriesDetail | null>(null)
const loading = ref(false)

async function loadSeries() {
  const slug = route.params.slug as string
  if (!slug) return

  loading.value = true
  try {
    const res = await getSeriesBySlug(slug)
    if (res.success) {
      series.value = res.data
    }
  } catch (error) {
    console.error('加载系列详情失败:', error)
  } finally {
    loading.value = false
  }
}

function goBack() {
  router.push('/series')
}

onMounted(loadSeries)
</script>

<template>
  <div class="series-detail-page">
    <AppNavbar />
    <main class="main-container">
      <button class="back-btn" @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        所有系列
      </button>

      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="8" animated />
      </div>

      <template v-else-if="series">
        <div class="series-header">
          <div v-if="series.coverImage" class="series-cover">
            <img :src="series.coverImage" :alt="series.title">
          </div>
          <div class="series-info">
            <h1 class="series-title">{{ series.title }}</h1>
            <p v-if="series.description" class="series-desc">{{ series.description }}</p>
            <span class="series-count">{{ series.postCount }} 篇文章</span>
          </div>
        </div>

        <div class="series-posts">
          <h2 class="section-title">文章列表</h2>
          <div v-if="series.posts.length === 0" class="empty-state">
            <el-empty description="该系列暂无文章" />
          </div>
          <PostCard
            v-for="post in series.posts"
            :key="post.id"
            :post="post"
          />
        </div>
      </template>

      <div v-else class="empty-state">
        <el-empty description="系列不存在" />
      </div>
    </main>
  </div>
</template>

<style scoped>
.series-detail-page {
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
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
}

.series-header {
  display: flex;
  gap: var(--space-2xl);
  margin-bottom: var(--space-2xl);
  padding: var(--space-2xl);
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.series-cover {
  flex-shrink: 0;
  width: 240px;
  height: 160px;
  border-radius: var(--radius-md);
  overflow: hidden;
}

.series-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.series-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.series-title {
  font-size: 1.75rem;
  font-weight: 700;
  margin-bottom: var(--space-sm);
  color: var(--text-primary);
}

.series-desc {
  font-size: 1rem;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: var(--space-md);
}

.series-count {
  font-size: 0.9rem;
  color: var(--primary-color);
  font-weight: 500;
}

.series-posts {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: var(--space-sm);
}

.empty-state {
  padding: var(--space-2xl);
  text-align: center;
}

@media (max-width: 768px) {
  .series-header {
    flex-direction: column;
  }

  .series-cover {
    width: 100%;
    height: 200px;
  }

  .series-title {
    font-size: 1.5rem;
  }
}
</style>
