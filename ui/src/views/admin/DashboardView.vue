<script setup lang="ts">
import { ref, onMounted, markRaw } from 'vue'
import { useRouter } from 'vue-router'
import { getStats } from '@/api/admin'
import { getViewStats } from '@/composables/useAnalytics'
import {
  Document, Collection, PriceTag, View,
  ChatDotSquare, Edit, Clock, FolderOpened, DataLine, ArrowRight, Plus
} from '@element-plus/icons-vue'
import type { BlogStats } from '@/types'

const router = useRouter()
const stats = ref<BlogStats | null>(null)
const loading = ref(true)
const visitTotal = ref(0)
const dailyViews = ref<{ date: string; count: number }[]>([])

interface StatCard {
  title: string
  value: number | string
  icon: string | object
  color: string
  path?: string
  subtitle?: string
}

const statCards = ref<StatCard[]>([])

function buildCards(s: BlogStats): StatCard[] {
  return [
    { title: '已发布文章', value: s.totalPosts, icon: markRaw(Document), color: '#7c6bff', path: '/admin/posts', subtitle: '篇文章' },
    { title: '草稿箱', value: s.totalDrafts, icon: markRaw(Edit), color: '#f59e0b', path: '/admin/posts', subtitle: '篇草稿' },
    { title: '分类', value: s.totalCategories, icon: markRaw(Collection), color: '#10b981', path: '/admin/categories', subtitle: '个分类' },
    { title: '标签', value: s.totalTags, icon: markRaw(PriceTag), color: '#6b7280', path: '/admin/tags', subtitle: '个标签' },
    { title: '总浏览量', value: s.totalViews.toLocaleString(), icon: markRaw(View), color: '#8b5cf6', subtitle: '次访问' },
    { title: '评论总数', value: s.totalComments, icon: markRaw(ChatDotSquare), color: '#ef4444', path: '/admin/comments', subtitle: '条评论' },
    { title: '待审核', value: s.pendingComments, icon: markRaw(Clock), color: '#f59e0b', path: '/admin/comments', subtitle: '条待审' },
    { title: '系列专题', value: s.totalSeries || 0, icon: markRaw(FolderOpened), color: '#8b5cf6', path: '/admin/series', subtitle: '个系列' },
  ]
}

const quickActions = [
  { name: '写文章', icon: markRaw(Plus), path: '/admin/posts/create', color: '#7c6bff' },
  { name: '管理文章', icon: markRaw(Document), path: '/admin/posts', color: '#3b82f6' },
  { name: '管理分类', icon: markRaw(Collection), path: '/admin/categories', color: '#10b981' },
  { name: '管理评论', icon: markRaw(ChatDotSquare), path: '/admin/comments', color: '#ef4444' },
]

function handleCardClick(card: StatCard) {
  if (card.path) {
    router.push(card.path)
  }
}

function navigateTo(path: string) {
  router.push(path)
}

onMounted(async () => {
  try {
    const res = await getStats()
    stats.value = res.data as BlogStats
    statCards.value = buildCards(res.data as BlogStats)
  } catch (e) {
    console.error('获取统计数据失败:', e)
  } finally {
    loading.value = false
  }

  try {
    const viewsRes = await getViewStats(14)
    visitTotal.value = viewsRes.data.total
    dailyViews.value = viewsRes.data.dailyViews
  } catch {
    // 静默失败
  }
})
</script>

<template>
  <div class="dashboard">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">仪表盘</h1>
        <p class="page-subtitle">欢迎回来，查看您的博客数据概览</p>
      </div>
      <button class="btn-primary" @click="navigateTo('/admin/posts/create')">
        <el-icon :size="18"><Plus /></el-icon>
        写文章
      </button>
    </header>

    <!-- 统计卡片 -->
    <section class="stats-section">
      <div class="stats-grid">
        <div
          v-for="(card, index) in statCards"
          :key="index"
          class="stat-card"
          :class="{ clickable: card.path }"
          @click="handleCardClick(card)"
        >
          <div class="stat-icon" :style="{ background: card.color + '15', color: card.color }">
            <el-icon :size="24"><component :is="card.icon" /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value" v-loading="loading">
              <span v-if="!loading">{{ card.value }}</span>
              <span v-else class="skeleton-text" />
            </div>
            <div class="stat-title">{{ card.title }}</div>
          </div>
          <div v-if="card.path" class="stat-arrow">
            <el-icon :size="16"><ArrowRight /></el-icon>
          </div>
        </div>
      </div>
    </section>

    <div class="dashboard-grid">
      <!-- 访问统计 -->
      <section class="chart-section">
        <div class="section-card">
          <div class="card-header">
            <div class="card-title">
              <el-icon :size="20" color="#7c6bff"><DataLine /></el-icon>
              <span>访问统计（近 14 天）</span>
            </div>
            <span class="visit-total">总计: {{ visitTotal.toLocaleString() }} 次访问</span>
          </div>
          <div class="chart-container">
            <div v-if="dailyViews.length > 0" class="bar-chart">
              <div
                v-for="day in dailyViews"
                :key="day.date"
                class="bar-item"
                :title="`${day.date}: ${day.count} 次访问`"
              >
                <div class="bar-wrapper">
                  <div
                    class="bar"
                    :style="{
                      height: Math.max(4, (day.count / Math.max(...dailyViews.map(d => d.count), 1)) * 100) + '%',
                      background: day.count > 0 ? 'linear-gradient(to top, #7c6bff, #a78bfa)' : '#e5e7eb'
                    }"
                  />
                </div>
                <span class="bar-label">{{ day.date.slice(5) }}</span>
              </div>
            </div>
            <div v-else class="chart-empty">
              <p>暂无访问数据</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 快捷操作 -->
      <section class="actions-section">
        <div class="section-card">
          <div class="card-header">
            <div class="card-title">
              <span>快捷操作</span>
            </div>
          </div>
          <div class="actions-grid">
            <button
              v-for="action in quickActions"
              :key="action.name"
              class="action-btn"
              @click="navigateTo(action.path)"
            >
              <div class="action-icon" :style="{ background: action.color + '15', color: action.color }">
                <el-icon :size="20"><component :is="action.icon" /></el-icon>
              </div>
              <span class="action-name">{{ action.name }}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 100%;
}

/* 页面标题 */
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-xl);
}

.page-title {
  font-size: 1.75rem;
  margin: 0 0 var(--space-xs);
}

.page-subtitle {
  font-size: 0.95rem;
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover {
  background: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(124, 107, 255, 0.3);
}

/* 统计卡片 */
.stats-section {
  margin-bottom: var(--space-xl);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-lg);
}

.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  transition: all var(--transition-fast);
}

.stat-card.clickable {
  cursor: pointer;
}

.stat-card.clickable:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--primary-color);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-content {
  flex: 1;
  min-width: 0;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: var(--space-xs);
  min-height: 1.5rem;
}

.skeleton-text {
  display: block;
  width: 60px;
  height: 24px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.stat-title {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.stat-arrow {
  color: var(--text-muted);
  opacity: 0;
  transition: opacity var(--transition-fast);
}

.stat-card:hover .stat-arrow {
  opacity: 1;
}

/* 网格布局 */
.dashboard-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: var(--space-xl);
}

.section-card {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-lg);
  border-bottom: 1px solid var(--border-color);
}

.card-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.visit-total {
  font-size: 0.9rem;
  color: var(--text-secondary);
  font-weight: 500;
}

/* 图表 */
.chart-container {
  padding: var(--space-xl);
  height: 280px;
}

.bar-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 100%;
  gap: var(--space-xs);
}

.bar-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}

.bar-wrapper {
  width: 100%;
  height: 200px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar {
  width: 100%;
  max-width: 24px;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  transition: all var(--transition-fast);
  min-height: 4px;
}

.bar-item:hover .bar {
  opacity: 0.8;
}

.bar-label {
  font-size: 0.7rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.chart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-muted);
}

/* 快捷操作 */
.actions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-md);
  padding: var(--space-lg);
}

.action-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-lg);
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.action-btn:hover {
  background: var(--bg-primary);
  border-color: var(--primary-color);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-name {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-primary);
}

/* 响应式 */
@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-md);
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .actions-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .bar-label {
    font-size: 0.6rem;
    transform: rotate(-45deg);
    transform-origin: center;
  }
}
</style>
