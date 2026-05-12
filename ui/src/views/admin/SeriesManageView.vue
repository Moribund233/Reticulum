<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Collection, Link, Loading } from '@element-plus/icons-vue'
import { getSeries } from '@/api/series'
import { createAdminSeries, updateAdminSeries, deleteAdminSeries } from '@/api/admin'
import type { Series } from '@/types'

const seriesList = ref<Series[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEditing = ref(false)
const formRef = ref()
const editingId = ref<string | null>(null)
const saving = ref(false)

const form = ref({
  title: '',
  slug: '',
  description: '',
  coverImage: '',
  sortOrder: 0
})

const rules = {
  title: [{ required: true, message: '请输入系列标题', trigger: 'blur' }],
  slug: [{ required: true, message: '请输入 URL 标识', trigger: 'blur' }]
}

async function loadSeries() {
  loading.value = true
  try {
    const res = await getSeries()
    if (res.success) {
      seriesList.value = res.data
    }
  } catch (error) {
    console.error('加载系列失败:', error)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  form.value = { title: '', slug: '', description: '', coverImage: '', sortOrder: 0 }
  dialogVisible.value = true
}

async function openEdit(series: Series) {
  isEditing.value = true
  editingId.value = series.id
  form.value = {
    title: series.title,
    slug: series.slug,
    description: series.description || '',
    coverImage: series.coverImage || '',
    sortOrder: series.sortOrder
  }
  dialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    if (isEditing.value && editingId.value) {
      await updateAdminSeries(editingId.value, form.value)
      ElMessage.success('系列已更新')
    } else {
      await createAdminSeries(form.value)
      ElMessage.success('系列已创建')
    }
    dialogVisible.value = false
    await loadSeries()
  } catch (error) {
    console.error('保存系列失败:', error)
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(id: string) {
  try {
    await ElMessageBox.confirm('确定要删除这个系列吗？', '确认删除', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
    await deleteAdminSeries(id)
    ElMessage.success('系列已删除')
    await loadSeries()
  } catch {
    // 取消删除
  }
}

onMounted(loadSeries)
</script>

<template>
  <div class="series-manage">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">系列管理</h1>
        <p class="page-subtitle">管理文章系列和专题</p>
      </div>
      <button class="btn-primary" @click="openCreate">
        <el-icon :size="18"><Plus /></el-icon>
        新建系列
      </button>
    </header>

    <!-- 系列列表 -->
    <div class="series-container" v-loading="loading">
      <div v-if="seriesList.length === 0 && !loading" class="empty-state">
        <el-empty description="暂无系列" />
      </div>

      <div v-else class="series-grid">
        <div
          v-for="series in seriesList"
          :key="series.id"
          class="series-card"
        >
          <div class="series-cover">
            <el-image
              v-if="series.coverImage"
              :src="series.coverImage"
              fit="cover"
              class="cover-img"
            >
              <template #error>
                <div class="cover-placeholder">
                  <el-icon :size="40"><Collection /></el-icon>
                </div>
              </template>
            </el-image>
            <div v-else class="cover-placeholder">
              <el-icon :size="40"><Collection /></el-icon>
            </div>
            <div class="series-badge">
              {{ series.postCount || 0 }} 篇
            </div>
          </div>
          <div class="series-content">
            <h3 class="series-title">{{ series.title }}</h3>
            <code class="series-slug">/series/{{ series.slug }}</code>
            <p v-if="series.description" class="series-desc">
              {{ series.description }}
            </p>
            <div class="series-meta">
              <span class="meta-item">
                <el-icon><Link /></el-icon>
                排序: {{ series.sortOrder }}
              </span>
            </div>
          </div>
          <div class="series-actions">
            <button class="action-btn" title="编辑" @click="openEdit(series)">
              <el-icon :size="16"><Edit /></el-icon>
            </button>
            <button class="action-btn danger" title="删除" @click="handleDelete(series.id)">
              <el-icon :size="16"><Delete /></el-icon>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEditing ? '编辑系列' : '新建系列'"
      width="600px"
      :close-on-click-modal="false"
      class="series-dialog"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="dialog-form"
      >
        <div class="form-row">
          <el-form-item label="系列标题" prop="title" class="form-col">
            <el-input
              v-model="form.title"
              placeholder="输入系列标题"
              size="large"
            />
          </el-form-item>
          <el-form-item label="URL 标识" prop="slug" class="form-col">
            <el-input
              v-model="form.slug"
              placeholder="url-slug"
              size="large"
            >
              <template #prepend>/series/</template>
            </el-input>
          </el-form-item>
        </div>
        <el-form-item label="描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="系列描述（可选）"
          />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="封面图片 URL" class="form-col-lg">
            <el-input
              v-model="form.coverImage"
              placeholder="https://example.com/image.jpg"
            />
          </el-form-item>
          <el-form-item label="排序权重" class="form-col-sm">
            <el-input-number
              v-model="form.sortOrder"
              :min="0"
              :max="999"
              style="width: 100%"
            />
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <button class="btn-secondary" @click="dialogVisible = false">
            取消
          </button>
          <button class="btn-primary" :disabled="saving" @click="submitForm">
            <el-icon v-if="saving" class="is-loading"><Loading /></el-icon>
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.series-manage {
  max-width: 1200px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border-color);
  flex-wrap: wrap;
  gap: 16px;
}

.page-title {
  font-size: 1.875rem;
  margin: 0 0 8px 0;
  letter-spacing: -0.025em;
}

.page-subtitle {
  font-size: 1rem;
}

.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover {
  background: var(--primary-color-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.btn-secondary {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-secondary:hover {
  background: var(--bg-tertiary);
}

.series-container {
  min-height: 400px;
}

.empty-state {
  padding: 80px 0;
}

.series-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
}

.series-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.2s ease;
}

.series-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.1);
}

.series-cover {
  position: relative;
  aspect-ratio: 16/9;
  overflow: hidden;
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #2563eb;
}

.series-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  font-size: 0.8rem;
  font-weight: 500;
  border-radius: 20px;
}

.series-content {
  padding: 20px;
}

.series-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.series-slug {
  display: inline-block;
  font-size: 0.85rem;
  color: var(--text-tertiary);
  background: var(--bg-secondary);
  padding: 4px 10px;
  border-radius: 6px;
  margin-bottom: 12px;
}

.series-desc {
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-secondary);
  margin: 0 0 16px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.series-meta {
  display: flex;
  gap: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.series-actions {
  display: flex;
  gap: 8px;
  padding: 0 20px 20px;
}

.action-btn {
  flex: 1;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: var(--bg-tertiary);
  color: var(--primary-color);
  border-color: var(--primary-color);
}

.action-btn.danger:hover {
  background: #fef2f2;
  color: #dc2626;
  border-color: #fecaca;
}

.dialog-form {
  padding: 10px 0;
}

.form-row {
  display: flex;
  gap: 16px;
}

.form-col {
  flex: 1;
}

.form-col-lg {
  flex: 2;
}

.form-col-sm {
  flex: 1;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.series-dialog .el-dialog__header) {
  padding: 24px 24px 0;
  margin: 0;
}

:deep(.series-dialog .el-dialog__body) {
  padding: 0 24px;
}

:deep(.series-dialog .el-dialog__footer) {
  padding: 16px 24px 24px;
}

:deep(.series-dialog .el-form-item__label) {
  font-weight: 500;
  color: var(--text-primary);
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .series-grid {
    grid-template-columns: 1fr;
  }

  .form-row {
    flex-direction: column;
    gap: 0;
  }

  .form-col,
  .form-col-lg,
  .form-col-sm {
    flex: none;
  }
}
</style>
