<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getStats } from '@/api/admin'
import { useRouter } from 'vue-router'
import {
  Document, Collection, PriceTag, View,
  ChatDotSquare, Edit, Clock, FolderOpened, DataLine
} from '@element-plus/icons-vue'
import { getViewStats } from '@/composables/useAnalytics'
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
}

const statCards = ref<StatCard[]>([])

function buildCards(s: BlogStats): StatCard[] {
  return [
    { title: '已发布文章', value: s.totalPosts, icon: Document, color: '#409eff', path: '/admin/posts' },
    { title: '草稿', value: s.totalDrafts, icon: Edit, color: '#e6a23c', path: '/admin/posts' },
    { title: '分类', value: s.totalCategories, icon: Collection, color: '#67c23a', path: '/admin/categories' },
    { title: '标签', value: s.totalTags, icon: PriceTag, color: '#909399', path: '/admin/tags' },
    { title: '总浏览量', value: s.totalViews, icon: View, color: '#a855f7' },
    { title: '评论总数', value: s.totalComments, icon: ChatDotSquare, color: '#f56c6c', path: '/admin/comments' },
    { title: '待审核评论', value: s.pendingComments, icon: Clock, color: '#e6a23c', path: '/admin/comments' },
    { title: '系列/专题', value: s.totalSeries || 0, icon: FolderOpened, color: '#a855f7', path: '/admin/series' },
  ]
}

function handleCardClick(card: StatCard) {
  if (card.path) {
    router.push(card.path)
  }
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
    <h2 class="page-title">仪表盘</h2>

    <el-row :gutter="20">
      <el-col
        v-for="(card, index) in statCards"
        :key="index"
        :xs="12"
        :sm="8"
        :md="6"
        class="stat-col"
      >
        <el-card
          shadow="hover"
          class="stat-card"
          :class="{ clickable: card.path }"
          @click="handleCardClick(card)"
        >
          <div class="stat-body">
            <div class="stat-icon" :style="{ background: card.color + '15', color: card.color }">
              <el-icon :size="24"><component :is="card.icon" /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value" v-loading="loading">
                <span v-if="!loading">{{ card.value }}</span>
              </div>
              <div class="stat-title">{{ card.title }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 访问统计 -->
    <el-card shadow="never" class="visit-stats">
      <template #header>
        <div class="card-header">
          <span><el-icon><DataLine /></el-icon> 访问统计（近 14 天）</span>
          <span class="visit-total">总计: {{ visitTotal }} 次访问</span>
        </div>
      </template>
      <div class="visit-chart">
        <div class="bar-chart">
          <div
            v-for="day in dailyViews"
            :key="day.date"
            class="bar-item"
            :title="`${day.date}: ${day.count} 次访问`"
          >
            <div
              class="bar"
              :style="{
                height: Math.max(4, (day.count / Math.max(...dailyViews.map(d => d.count), 1)) * 120) + 'px'
              }"
            />
            <span class="bar-label">{{ day.date.slice(5) }}</span>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 快捷操作 -->
    <el-card shadow="never" class="quick-actions">
      <template #header>
        <span>快捷操作</span>
      </template>
      <div class="actions-grid">
        <el-button type="primary" @click="router.push('/admin/posts/create')">
          <el-icon><Edit /></el-icon>
          写文章
        </el-button>
        <el-button @click="router.push('/admin/categories')">
          <el-icon><Collection /></el-icon>
          管理分类
        </el-button>
        <el-button @click="router.push('/admin/tags')">
          <el-icon><PriceTag /></el-icon>
          管理标签
        </el-button>
        <el-button @click="router.push('/admin/comments')">
          <el-icon><ChatDotSquare /></el-icon>
          管理评论
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1200px;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--el-text-color-primary, #303133);
  margin: 0 0 20px;
}

.stat-col {
  margin-bottom: 20px;
}

.stat-card {
  cursor: default;
}

.stat-card.clickable {
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.stat-card.clickable:hover {
  transform: translateY(-2px);
}

.stat-body {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 52px;
  height: 52px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
  min-width: 0;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--el-text-color-primary, #303133);
  line-height: 1.2;
  min-height: 2rem;
}

.stat-title {
  font-size: 0.85rem;
  color: var(--el-text-color-secondary, #909399);
  margin-top: 2px;
}

.quick-actions {
  margin-top: 20px;
}

.actions-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.visit-stats {
  margin-top: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.visit-total {
  font-size: 0.85rem;
  color: var(--el-text-color-secondary);
}

.visit-chart {
  overflow-x: auto;
}

.bar-chart {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  min-height: 160px;
  padding-top: 20px;
}

.bar-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 24px;
}

.bar {
  width: 100%;
  max-width: 32px;
  background: linear-gradient(to top, #409eff, #79bbff);
  border-radius: 4px 4px 0 0;
  transition: height 0.3s ease;
  min-height: 4px;
}

.bar-label {
  font-size: 0.7rem;
  color: var(--el-text-color-secondary);
  writing-mode: vertical-lr;
  font-size: 0.65rem;
}

@media (min-width: 768px) {
  .bar-label {
    writing-mode: horizontal-tb;
  }
}
</style>
