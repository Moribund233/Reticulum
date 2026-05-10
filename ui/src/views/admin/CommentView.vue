<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getAdminComments, approveComment, deleteComment } from '@/api/admin'
import { Delete, Check, Close } from '@element-plus/icons-vue'
import type { Comment } from '@/types'

const comments = ref<Comment[]>([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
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

function handleFilterChange(val: string | number | boolean | undefined) {
  filterMode.value = (val as string) as 'all' | 'approved' | 'pending'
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
    <div class="page-header">
      <h2 class="page-title">评论管理</h2>
    </div>

    <el-card shadow="never" class="filter-bar">
      <el-radio-group :model-value="filterMode" @change="handleFilterChange">
        <el-radio-button value="pending">待审核 ({{ total }})</el-radio-button>
        <el-radio-button value="approved">已通过</el-radio-button>
        <el-radio-button value="all">全部</el-radio-button>
      </el-radio-group>
    </el-card>

    <el-card shadow="never" v-loading="loading">
      <div v-if="comments.length === 0 && !loading" class="empty-state">
        <el-empty description="暂无评论" />
      </div>

      <div v-for="comment in comments" :key="comment.id" class="comment-item">
        <div class="comment-header">
          <div class="comment-author">
            <el-avatar :size="32">{{ comment.authorName.charAt(0).toUpperCase() }}</el-avatar>
            <div class="author-info">
              <strong>{{ comment.authorName }}</strong>
              <span class="comment-email">{{ comment.authorEmail }}</span>
            </div>
          </div>
          <div class="comment-meta">
            <span class="comment-post" v-if="comment.post">
              on <router-link :to="`/post/${comment.post.slug}`" target="_blank">
                {{ comment.post.title }}
              </router-link>
            </span>
            <span class="comment-time">{{ new Date(comment.createdAt).toLocaleString('zh-CN') }}</span>
          </div>
        </div>
        <div class="comment-body">
          {{ comment.content }}
        </div>
        <div class="comment-actions">
          <el-button
            v-if="!comment.isApproved"
            type="success"
            size="small"
            @click="handleApprove(comment.id)"
          >
            <el-icon><Check /></el-icon> 通过
          </el-button>
          <el-button
            v-if="!comment.isApproved"
            type="warning"
            size="small"
            @click="handleReject(comment.id)"
          >
            <el-icon><Close /></el-icon> 拒绝
          </el-button>
          <el-button
            type="danger"
            size="small"
            text
            @click="confirmDelete(comment)"
          >
            <el-icon><Delete /></el-icon> 删除
          </el-button>
        </div>
      </div>

      <div class="pagination-wrap" v-if="total > pageSize">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.comment-mgmt {
  max-width: 1000px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
  color: var(--el-text-color-primary);
}

.filter-bar {
  margin-bottom: 16px;
}

.comment-item {
  padding: 16px 0;
  border-bottom: 1px solid var(--el-border-color-light, #e4e7ed);
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
  flex-wrap: wrap;
  gap: 8px;
}

.comment-author {
  display: flex;
  align-items: center;
  gap: 10px;
}

.author-info {
  display: flex;
  flex-direction: column;
}

.comment-email {
  font-size: 0.8rem;
  color: var(--el-text-color-secondary, #909399);
}

.comment-meta {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 0.85rem;
  color: var(--el-text-color-secondary, #909399);
  flex-wrap: wrap;
}

.comment-post a {
  color: var(--el-color-primary, #409eff);
  text-decoration: none;
}

.comment-body {
  padding-left: 42px;
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--el-text-color-primary, #303133);
  white-space: pre-wrap;
  word-break: break-word;
}

.comment-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  padding-left: 42px;
}

.empty-state {
  padding: 40px 0;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-light, #e4e7ed);
}
</style>
