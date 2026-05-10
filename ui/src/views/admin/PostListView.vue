<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAdminPosts, deleteAdminPost } from '@/api/admin'
import { Edit, Delete, Plus } from '@element-plus/icons-vue'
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

const statusMap: Record<string, { type: 'success' | 'warning' | 'info' | 'danger'; label: string }> = {
  published: { type: 'success', label: '已发布' },
  draft: { type: 'warning', label: '草稿' },
  archived: { type: 'info', label: '已归档' },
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

function handleStatusChange(val: string | number | boolean | undefined) {
  statusFilter.value = val as string
  page.value = 1
  loadPosts()
}

function getPostStatus(status: string) {
  return statusMap[status] || { type: 'info', label: status }
}

// function viewOnSite(slug: string) {
//   window.open(`/post/${slug}`, '_blank')
// }

onMounted(() => {
  loadPosts()
})
</script>

<template>
  <div class="post-list">
    <div class="page-header">
      <h2 class="page-title">文章管理</h2>
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        写文章
      </el-button>
    </div>

    <!-- 筛选栏 -->
    <el-card shadow="never" class="filter-bar">
      <div class="filter-row">
        <el-radio-group
          :model-value="statusFilter"
          @change="handleStatusChange"
        >
          <el-radio-button
            v-for="opt in statusOptions"
            :key="opt.value"
            :value="opt.value"
          >
            {{ opt.label }}
          </el-radio-button>
        </el-radio-group>

        <span class="post-count">共 {{ total }} 篇文章</span>
      </div>
    </el-card>

    <!-- 文章列表 -->
    <el-card shadow="never" v-loading="loading">
      <el-table
        :data="posts"
        stripe
        style="width: 100%"
        v-if="!loading"
      >
        <el-table-column prop="title" label="标题" min-width="300">
          <template #default="{ row }">
            <div class="post-title-cell">
              <span class="post-title-text">{{ row.title }}</span>
              <el-tag
                :type="getPostStatus(row.status || 'draft').type"
                size="small"
                class="status-tag"
              >
                {{ getPostStatus(row.status || 'draft').label }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="分类" width="120">
          <template #default="{ row }">
            {{ row.category?.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="viewCount" label="阅读" width="80" align="center" />
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ row.createdAt ? new Date(row.createdAt).toLocaleString('zh-CN') : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              text
              type="primary"
              size="small"
              @click="handleEdit(row.id)"
            >
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
            <el-button
              text
              type="danger"
              size="small"
              :loading="deleting"
              @click="confirmDelete(row.id, row.title)"
            >
              <el-icon><Delete /></el-icon> 删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 空状态 -->
      <el-empty v-if="!loading && posts.length === 0" description="暂无文章" />

      <!-- 分页 -->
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
.post-list {
  max-width: 1200px;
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
  color: var(--el-text-color-primary, #303133);
  margin: 0;
}

.filter-bar {
  margin-bottom: 16px;
}

.filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.post-count {
  font-size: 0.85rem;
  color: var(--el-text-color-secondary, #909399);
}

.post-title-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.post-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-tag {
  flex-shrink: 0;
}

.pagination-wrap {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-light, #e4e7ed);
}
</style>
