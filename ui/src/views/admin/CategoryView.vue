<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getCategories } from '@/api/categories'
import { createAdminCategory, updateAdminCategory, deleteAdminCategory } from '@/api/admin'
import { Edit, Delete, Plus, Collection } from '@element-plus/icons-vue'
import type { Category } from '@/types'

const categories = ref<Category[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)

const form = ref({
  name: '',
  slug: '',
  description: '',
})

async function loadData() {
  loading.value = true
  try {
    categories.value = await getCategories()
  } catch (e) {
    console.error('加载分类失败:', e)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = { name: '', slug: '', description: '' }
  dialogVisible.value = true
}

function openEdit(cat: Category) {
  editingId.value = cat.id
  form.value = {
    name: cat.name,
    slug: cat.slug,
    description: cat.description || '',
  }
  dialogVisible.value = true
}

function closeDialog() {
  dialogVisible.value = false
  form.value = { name: '', slug: '', description: '' }
  editingId.value = null
}

async function handleSave() {
  if (!form.value.name || !form.value.slug) {
    ElMessage.warning('请填写名称和 URL 标识')
    return
  }

  saving.value = true
  try {
    if (editingId.value) {
      await updateAdminCategory(editingId.value, form.value)
      ElMessage.success('分类已更新')
    } else {
      await createAdminCategory(form.value)
      ElMessage.success('分类已创建')
    }
    closeDialog()
    loadData()
  } catch {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

function confirmDelete(cat: Category) {
  ElMessageBox.confirm(
    `确定要删除分类「${cat.name}」吗？`,
    '确认删除',
    { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await deleteAdminCategory(cat.id)
      ElMessage.success('分类已删除')
      loadData()
    } catch {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

onMounted(loadData)
</script>

<template>
  <div class="category-mgmt">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">分类管理</h1>
        <p class="page-subtitle">管理博客文章分类</p>
      </div>
      <button class="btn-primary" @click="openCreate">
        <el-icon :size="18"><Plus /></el-icon>
        新建分类
      </button>
    </header>

    <!-- 分类列表 -->
    <div class="categories-container" v-loading="loading">
      <div v-if="categories.length === 0 && !loading" class="empty-state">
        <el-empty description="暂无分类" />
      </div>

      <div v-else class="categories-grid">
        <div
          v-for="cat in categories"
          :key="cat.id"
          class="category-card"
        >
          <div class="category-icon">
            <el-icon :size="24" color="#10b981"><Collection /></el-icon>
          </div>
          <div class="category-content">
            <h3 class="category-name">{{ cat.name }}</h3>
            <code class="category-slug">/category/{{ cat.slug }}</code>
            <p v-if="cat.description" class="category-desc">
              {{ cat.description }}
            </p>
          </div>
          <div class="category-stats">
            <span class="stat-value">{{ cat.postCount || 0 }}</span>
            <span class="stat-label">篇文章</span>
          </div>
          <div class="category-actions">
            <button
              class="action-btn"
              title="编辑"
              @click="openEdit(cat)"
            >
              <el-icon :size="16"><Edit /></el-icon>
            </button>
            <button
              class="action-btn danger"
              title="删除"
              @click="confirmDelete(cat)"
            >
              <el-icon :size="16"><Delete /></el-icon>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑分类' : '新建分类'"
      width="500px"
      :close-on-click-modal="false"
      class="category-dialog"
    >
      <div class="dialog-form">
        <div class="form-group">
          <label class="form-label">分类名称 <span class="required">*</span></label>
          <input
            v-model="form.name"
            type="text"
            placeholder="输入分类名称"
            class="form-input"
          >
        </div>
        <div class="form-group">
          <label class="form-label">URL 标识 <span class="required">*</span></label>
          <div class="slug-input-wrapper">
            <span class="slug-prefix">/category/</span>
            <input
              v-model="form.slug"
              type="text"
              placeholder="url-slug"
              class="slug-input"
            >
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">分类描述</label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="分类描述（选填）"
            class="form-textarea"
          />
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <button class="btn-secondary" @click="closeDialog">取消</button>
          <button class="btn-primary" :disabled="saving" @click="handleSave">
            <span v-if="saving" class="spinner" />
            <span v-else>保存</span>
          </button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.category-mgmt {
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

.btn-primary,
.btn-secondary {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  height: 44px;
  padding: 0 var(--space-lg);
  font-size: 0.95rem;
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(124, 107, 255, 0.3);
}

.btn-secondary {
  background: var(--bg-primary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-secondary:hover {
  background: var(--bg-tertiary);
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 分类列表 */
.categories-container {
  min-height: 400px;
}

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: var(--space-lg);
}

.category-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
  padding: var(--space-lg);
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  transition: all var(--transition-fast);
}

.category-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary-color);
}

.category-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  background: #d1fae5;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.category-content {
  flex: 1;
  min-width: 0;
}

.category-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--space-xs);
}

.category-slug {
  display: block;
  font-size: 0.85rem;
  color: var(--text-muted);
  font-family: monospace;
  margin-bottom: var(--space-xs);
}

.category-desc {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.category-stats {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-secondary);
  border-radius: var(--radius-md);
  flex-shrink: 0;
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.category-actions {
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

/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
}

/* 对话框样式 */
:deep(.category-dialog) {
  border-radius: var(--radius-lg);
}

.dialog-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.form-label {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
}

.required {
  color: #ef4444;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all var(--transition-fast);
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.form-textarea {
  resize: vertical;
  line-height: 1.6;
}

.slug-input-wrapper {
  display: flex;
  align-items: center;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  transition: all var(--transition-fast);
}

.slug-input-wrapper:focus-within {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.slug-prefix {
  padding: var(--space-sm) var(--space-sm) var(--space-sm) var(--space-md);
  color: var(--text-muted);
  font-size: 0.9rem;
  font-family: monospace;
}

.slug-input {
  flex: 1;
  padding: var(--space-sm) var(--space-md) var(--space-sm) 0;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 0.95rem;
  font-family: monospace;
}

.slug-input:focus {
  outline: none;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}

/* 响应式 */
@media (max-width: 640px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-md);
  }

  .categories-grid {
    grid-template-columns: 1fr;
  }

  .category-card {
    flex-wrap: wrap;
  }

  .category-actions {
    width: 100%;
    justify-content: flex-end;
    margin-top: var(--space-sm);
  }
}
</style>
