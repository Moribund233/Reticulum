<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Refresh } from '@element-plus/icons-vue'
import AppNavbar from '@/components/AppNavbar.vue'
import { getSeries } from '@/api/series'
import type { Series } from '@/types'

const router = useRouter()
const seriesList = ref<Series[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadSeries() {
  loading.value = true
  error.value = null
  try {
    const res = await getSeries()
    if (res.success) {
      seriesList.value = res.data
    } else {
      error.value = res.message || '加载失败'
    }
  } catch (err) {
    console.error('加载系列列表失败:', err)
    error.value = '网络错误，请稍后重试'
  } finally {
    loading.value = false
  }
}

function retryLoad() {
  loadSeries()
}

function goToSeries(slug: string) {
  router.push(`/series/${slug}`)
}

onMounted(loadSeries)
</script>

<template>
  <div class="series-list-page">
    <AppNavbar />
    <main class="main-container">
      <h1 class="page-title">文章系列</h1>
      <p class="page-desc">按主题组织的系列文章，帮助你系统性地阅读</p>

      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="6" animated />
      </div>

      <div v-else-if="error" class="error-state">
        <el-result
          icon="error"
          :title="error"
          sub-title="点击重试按钮重新加载"
        >
          <template #extra>
            <el-button type="primary" @click="retryLoad">
              <el-icon><Refresh /></el-icon>
              重试
            </el-button>
          </template>
        </el-result>
      </div>

      <div v-else-if="seriesList.length === 0" class="empty-state">
        <el-empty description="暂无系列" />
      </div>

      <div v-else class="series-grid">
        <div
          v-for="series in seriesList"
          :key="series.id"
          class="series-card"
          @click="goToSeries(series.slug)"
        >
          <div v-if="series.coverImage" class="series-cover">
            <img :src="series.coverImage" :alt="series.title">
          </div>
          <div class="series-body">
            <h2 class="series-title">{{ series.title }}</h2>
            <p v-if="series.description" class="series-desc">{{ series.description }}</p>
            <div class="series-meta">
              <span class="series-count">{{ series.postCount }} 篇文章</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.series-list-page {
  min-height: 100vh;
}

.main-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: var(--space-2xl) var(--space-lg);
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: var(--space-sm);
  color: var(--text-primary);
}

.page-desc {
  color: var(--text-secondary);
  margin-bottom: var(--space-2xl);
}

.loading-container {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
}

.series-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--space-xl);
}

.series-card {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: transform var(--transition-normal), box-shadow var(--transition-normal);
  border: 1px solid var(--border-color);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.series-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}

.series-cover img {
  width: 100%;
  height: 180px;
  object-fit: cover;
}

.series-body {
  padding: var(--space-lg);
}

.series-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: var(--space-sm);
  color: var(--text-primary);
}

.series-desc {
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: var(--space-md);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.series-meta {
  font-size: 0.85rem;
  color: var(--text-tertiary);
}

.empty-state,
.error-state {
  padding: var(--space-2xl);
}

@media (max-width: 768px) {
  .series-grid {
    grid-template-columns: 1fr;
  }
}
</style>
