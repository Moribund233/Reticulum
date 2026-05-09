<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getStats } from '@/api/admin'
import { useRouter } from 'vue-router'
import {
  Document, Collection, PriceTag, View,
  ChatDotSquare, Edit, Clock
} from '@element-plus/icons-vue'
import type { BlogStats } from '@/types'

const router = useRouter()
const stats = ref<BlogStats | null>(null)
const loading = ref(true)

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
</style>
