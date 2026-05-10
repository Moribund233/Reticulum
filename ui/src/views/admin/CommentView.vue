<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getAdminComments, approveComment, deleteComment } from '@/api/admin'
import { Delete, Check, Close, ChatDotRound } from '@element-plus/icons-vue'
import type { Comment } from '@/types'

const comments = ref<Comment[]>([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const filterMode = ref<'all' | 'approved' | 'pending'>('pending')

async function loadData() {
  loading.value = true
  try {
    const res = await getAdminComments({
      page: page.value,
      pageSize: pageSize.value,
      approved: filterMode.value,
    })
    comments.value = res.data || []
    total.value = res.pagination?.total || 0
  } catch (e) {
    console.error('加载评论失败:', e)
  } finally {
    loading.value = false
  }
}

async function handleApprove(id: string) {
  try {
    await approveComment(id, true)
    ElMessage.success('评论已通过审核')
    loadData()
  } catch {
    ElMessage.error('操作失败')
  }
}

async function handleReject(id: string) {
  try {
    await approveComment(id, false)
    ElMessage.success('评论已拒绝')
    loadData()
  } catch {
    ElMessage.error('操作失败')
  }
}

async function handleDelete(id: string) {
  try {
    await deleteComment(id)
    ElMessage.success('评论已删除')
    loadData()
  } catch {
    ElMessage.error('删除失败')
  }
}

function confirmDelete(comment: Comment) {
  ElMessageBox.confirm(
    '确定要删除此评论吗？此操作不可恢复。',
    '确认删除',
    { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
  ).then(() => handleDelete(comment.id)).catch(() => {})
}

function handleFilterChange(val: 'all' | 'approved' | 'pending') {
  filterMode.value = val
  page.value = 1
  loadData()
}

function handlePageChange(val: number) {
  page.value = val
  loadData()
}

onMounted(loadData)
</script>

<template>
  <div class="comment-mgmt">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">评论管理</h1>
        <p class="page-subtitle">审核和管理用户评论</p>
      </div>
    </header>

    <!-- 筛选标签 -->
    <div class="filter-tabs">
      <button
        class="filter-tab"
        :class="{ active: filterMode === 'pending' }"
        @click="handleFilterChange('pending')"
      >
        <el-icon><ChatDotRound /></el-icon>
        待审核
        <span v-if="filterMode === 'pending'" class="tab-badge">{{ total }}</span>
      </button>
      <button
        class="filter-tab"
        :class="{ active: filterMode === 'approved' }"
        @click="handleFilterChange('approved')"
      >
        <el-icon><Check /></el-icon>
        已通过
      </button>
      <button
        class="filter-tab"
        :class="{ active: filterMode === 'all' }"
        @click="handleFilterChange('all')"
      >
        全部评论
      </button>
    </div>

    <!-- 评论列表 -->
    <div class="comments-container" v-loading="loading">
      <div v-if="comments.length === 0 && !loading" class="empty-state">
        <el-empty :description="filterMode === 'pending' ? '暂无待审核评论' : '暂无评论'" />
      </div>

      <div v-else class="comments-list">
        <div
          v-for="comment in comments"
          :key="comment.id"
          class="comment-card"
          :class="{ 'pending': !comment.isApproved }"
        >
          <div class="comment-header">
            <div class="comment-author">
              <div class="author-avatar">
                {{ comment.authorName.charAt(0).toUpperCase() }}
              </div>
              <div class="author-info">
                <span class="author-name">{{ comment.authorName }}</span>
                <span class="author-email">{{ comment.authorEmail }}</span>
              </div>
            </div>
            <div class="comment-meta">
              <span v-if="!comment.isApproved" class="status-badge pending">待审核</span>
              <span v-else class="status-badge approved">已通过</span>
              <span class="comment-time">{{ new Date(comment.createdAt).toLocaleString('zh-CN') }}</span>
            </div>
          </div>

          <div class="comment-content">
            <p class="comment-text">{{ comment.content }}</p>
            <div v-if="comment.post" class="comment-post">
              <span>评论文章：</span>
              <router-link :to="`/post/${comment.post.slug}`" target="_blank" class="post-link">
                {{ comment.post.title }}
              </router-link>
            </div>
          </div>

          <div class="comment-actions">
            <template v-if="!comment.isApproved">
              <button class="btn-approve" @click="handleApprove(comment.id)">
                <el-icon><Check /></el-icon>
                通过
              </button>
              <button class="btn-reject" @click="handleReject(comment.id)">
                <el-icon><Close /></el-icon>
                拒绝
              </button>
            </template>
            <button class="btn-delete" @click="confirmDelete(comment)">
              <el-icon><Delete /></el-icon>
              删除
            </button>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination-wrapper">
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
.comment-mgmt {
  max-width: 1000px;
}

.page-header {
  margin-bottom: 24px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border-color);
}

.page-title {
  font-size: 1.875rem;
  margin: 0 0 8px 0;
  letter-spacing: -0.025em;
}

.page-subtitle {
  font-size: 1rem;
}

.filter-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  padding: 4px;
  background: var(--bg-secondary);
  border-radius: 10px;
  width: fit-content;
}

.filter-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: transparent;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-tab:hover {
  color: var(--text-primary);
}

.filter-tab.active {
  background: var(--card-bg);
  color: var(--primary-color);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.tab-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: var(--primary-color);
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 10px;
}

.comments-container {
  min-height: 400px;
}

.empty-state {
  padding: 80px 0;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.comment-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 20px;
  transition: all 0.2s ease;
}

.comment-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.comment-card.pending {
  border-left: 3px solid #f59e0b;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.comment-author {
  display: flex;
  align-items: center;
  gap: 12px;
}

.author-avatar {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-color-dark) 100%);
  color: white;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 50%;
}

.author-info {
  display: flex;
  flex-direction: column;
}

.author-name {
  font-weight: 600;
  color: var(--text-primary);
}

.author-email {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.comment-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-badge {
  padding: 4px 10px;
  font-size: 0.8rem;
  font-weight: 500;
  border-radius: 20px;
}

.status-badge.pending {
  background: #fef3c7;
  color: #92400e;
}

.status-badge.approved {
  background: #d1fae5;
  color: #065f46;
}

.comment-time {
  font-size: 0.85rem;
  color: var(--text-tertiary);
}

.comment-content {
  margin-bottom: 16px;
}

.comment-text {
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--text-primary);
  margin: 0 0 12px 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.comment-post {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.post-link {
  color: var(--primary-color);
  text-decoration: none;
  font-weight: 500;
}

.post-link:hover {
  text-decoration: underline;
}

.comment-actions {
  display: flex;
  gap: 8px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
}

.comment-actions button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-approve {
  background: #d1fae5;
  color: #065f46;
}

.btn-approve:hover {
  background: #a7f3d0;
}

.btn-reject {
  background: #fee2e2;
  color: #991b1b;
}

.btn-reject:hover {
  background: #fecaca;
}

.btn-delete {
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
  margin-left: auto;
}

.btn-delete:hover {
  background: #fef2f2;
  color: #dc2626;
  border-color: #fecaca;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--border-color);
}

@media (max-width: 768px) {
  .filter-tabs {
    width: 100%;
    overflow-x: auto;
  }

  .comment-header {
    flex-direction: column;
  }

  .comment-meta {
    width: 100%;
    justify-content: space-between;
  }

  .comment-actions {
    flex-wrap: wrap;
  }

  .btn-delete {
    margin-left: 0;
  }
}
</style>
