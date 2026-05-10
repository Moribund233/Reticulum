<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAdminPosts, deleteAdminPost } from '@/api/admin'
import { Edit, Delete, Plus, ArrowRight } from '@element-plus/icons-vue'
import type { Post } from '@/types'

const router = useRouter()

const posts = ref<Post[]>([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const statusFilter = ref('')
const deleting = ref(false)

const statusOptions = [
  { label: '全部', value: '' },
  { label: '已发布', value: 'published' },
  { label: '草稿', value: 'draft' },
  { label: '已归档', value: 'archived' },
]

const statusMap: Record<string, { color: string; label: string }> = {
  published: { color: '#10b981', label: '已发布' },
  draft: { color: '#f59e0b', label: '草稿' },
  archived: { color: '#6b7280', label: '已归档' },
}

async function loadPosts() {
  loading.value = true
  try {
    const res = await getAdminPosts({
      page: page.value,
      pageSize: pageSize.value,
      status: statusFilter.value || undefined,
    })
    posts.value = res.data as Post[]
    total.value = res.pagination?.total || 0
  } catch (e) {
    console.error('加载文章列表失败:', e)
  } finally {
    loading.value = false
  }
}

function handleEdit(id: string) {
  router.push(`/admin/posts/edit/${id}`)
}

function handleCreate() {
  router.push('/admin/posts/create')
}

async function handleDelete(id: string) {
  try {
    deleting.value = true
    await deleteAdminPost(id)
    ElMessage.success('文章已删除')
    loadPosts()
  } catch {
    ElMessage.error('删除失败')
  } finally {
    deleting.value = false
  }
}

function confirmDelete(id: string, title: string) {
  ElMessageBox.confirm(
    `确定要删除文章「${title}」吗？此操作不可恢复。`,
    '确认删除',
    { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
  ).then(() => handleDelete(id)).catch(() => {})
}

function handlePageChange(val: number) {
  page.value = val
  loadPosts()
}

function handleStatusChange(val: string) {
  statusFilter.value = val
  page.value = 1
  loadPosts()
}

function getPostStatus(status: string) {
  return statusMap[status] || { color: '#6b7280', label: status }
}

function formatDate(date: string | undefined): string {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function viewOnSite(slug: string) {
  window.open(`/post/${slug}`, '_blank')
}

onMounted(() => {
  loadPosts()
})
</script>

<template>
  <div class="post-list">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">文章管理</h1>
        <p class="page-subtitle">管理您的博客文章</p>
      </div>
      <button class="btn-primary" @click="handleCreate">
        <el-icon :size="18"><Plus /></el-icon>
        写文章
      </button>
    </header>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div class="filter-tabs">
        <button
          v-for="opt in statusOptions"
          :key="opt.value"
          class="filter-tab"
          :class="{ active: statusFilter === opt.value }"
          @click="handleStatusChange(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
      <div class="filter-info">
        共 <strong>{{ total }}</strong> 篇文章
      </div>
    </div>

    <!-- 文章列表 -->
    <div class="posts-container" v-loading="loading">
      <div v-if="posts.length === 0 && !loading" class="empty-state">
        <el-empty description="暂无文章" />
      </div>

      <div v-else class="posts-list">
        <article
          v-for="post in posts"
          :key="post.id"
          class="post-card"
        >
          <div class="post-content">
            <div class="post-header-row">
              <h3 class="post-title" @click="handleEdit(post.id)">
                {{ post.title }}
              </h3>
              <span
                class="status-badge"
                :style="{ background: getPostStatus(post.status || 'draft').color + '15', color: getPostStatus(post.status || 'draft').color }"
              >
                {{ getPostStatus(post.status || 'draft').label }}
              </span>
            </div>

            <div class="post-meta">
              <span class="meta-item">
                <span class="meta-label">分类</span>
                <span class="meta-value">{{ post.category?.name || '未分类' }}</span>
              </span>
              <span class="meta-item">
                <span class="meta-label">阅读</span>
                <span class="meta-value">{{ post.viewCount || 0 }}</span>
              </span>
              <span class="meta-item">
                <span class="meta-label">创建于</span>
                <span class="meta-value">{{ formatDate(post.createdAt) }}</span>
              </span>
              <span v-if="post.publishedAt" class="meta-item">
                <span class="meta-label">发布于</span>
                <span class="meta-value">{{ formatDate(post.publishedAt) }}</span>
              </span>
            </div>

            <p v-if="post.excerpt" class="post-excerpt">
              {{ post.excerpt }}
            </p>

            <div v-if="post.tags && post.tags.length > 0" class="post-tags">
              <span
                v-for="tag in post.tags.slice(0, 3)"
                :key="tag.id"
                class="tag"
              >
                {{ tag.name }}
              </span>
              <span v-if="post.tags.length > 3" class="tag-more">
                +{{ post.tags.length - 3 }}
              </span>
            </div>
          </div>

          <div class="post-actions">
            <button
              class="action-btn"
              title="编辑"
              @click="handleEdit(post.id)"
            >
              <el-icon :size="16"><Edit /></el-icon>
            </button>
            <button
              class="action-btn"
              title="查看"
              @click="viewOnSite(post.slug)"
            >
              <el-icon :size="16"><ArrowRight /></el-icon>
            </button>
            <button
              class="action-btn danger"
              title="删除"
              :disabled="deleting"
              @click="confirmDelete(post.id, post.title)"
            >
              <el-icon :size="16"><Delete /></el-icon>
            </button>
          </div>
        </article>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.post-list {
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

/* 筛选栏 */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-lg);
  padding-bottom: var(--space-lg);
  border-bottom: 1px solid var(--border-color);
}

.filter-tabs {
  display: flex;
  gap: var(--space-xs);
}

.filter-tab {
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.filter-tab:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.filter-tab.active {
  background: var(--primary-light);
  color: var(--primary-color);
}

.filter-info {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.filter-info strong {
  color: var(--text-primary);
  font-weight: 600;
}

/* 文章列表 */
.posts-container {
  min-height: 400px;
}

.posts-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.post-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-lg);
  padding: var(--space-lg);
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  transition: all var(--transition-fast);
}

.post-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary-color);
}

.post-content {
  flex: 1;
  min-width: 0;
}

.post-header-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-sm);
}

.post-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  cursor: pointer;
  transition: color var(--transition-fast);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.post-title:hover {
  color: var(--primary-color);
}

.status-badge {
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  flex-shrink: 0;
}

.post-meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  margin-bottom: var(--space-sm);
}

.meta-item {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: 0.85rem;
}

.meta-label {
  color: var(--text-muted);
}

.meta-value {
  color: var(--text-secondary);
  font-weight: 500;
}

.post-excerpt {
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.5;
  margin: 0 0 var(--space-sm);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.tag {
  padding: 2px 10px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.tag-more {
  padding: 2px 10px;
  font-size: 0.8rem;
  color: var(--text-muted);
}

/* 操作按钮 */
.post-actions {
  display: flex;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.action-btn:hover {
  background: var(--primary-light);
  color: var(--primary-color);
  border-color: var(--primary-color);
}

.action-btn.danger:hover {
  background: #fef2f2;
  color: #dc2626;
  border-color: #dc2626;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

/* 分页 */
.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: var(--space-xl);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--border-color);
}

/* 响应式 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-md);
  }

  .filter-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-md);
  }

  .filter-tabs {
    width: 100%;
    overflow-x: auto;
    padding-bottom: var(--space-xs);
  }

  .post-card {
    flex-direction: column;
    gap: var(--space-md);
  }

  .post-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .post-meta {
    gap: var(--space-sm);
  }
}
</style>
