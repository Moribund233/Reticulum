<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getTags } from '@/api/tags'
import { createAdminTag, updateAdminTag, deleteAdminTag } from '@/api/admin'
import { Edit, Delete, Plus, PriceTag, Loading } from '@element-plus/icons-vue'
import type { Tag } from '@/types'

const tags = ref<Tag[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)

const form = ref({
  name: '',
  slug: '',
})

const rules = {
  name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }],
  slug: [{ required: true, message: '请输入 URL 标识', trigger: 'blur' }],
}

async function loadData() {
  loading.value = true
  try {
    tags.value = await getTags()
  } catch (e) {
    console.error('加载标签失败:', e)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = { name: '', slug: '' }
  dialogVisible.value = true
}

function openEdit(tag: Tag) {
  editingId.value = tag.id
  form.value = { name: tag.name, slug: tag.slug }
  dialogVisible.value = true
}

async function handleSave() {
  saving.value = true
  try {
    if (editingId.value) {
      await updateAdminTag(editingId.value, form.value)
      ElMessage.success('标签已更新')
    } else {
      await createAdminTag(form.value)
      ElMessage.success('标签已创建')
    }
    dialogVisible.value = false
    loadData()
  } catch {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

function confirmDelete(tag: Tag) {
  ElMessageBox.confirm(
    `确定要删除标签「${tag.name}」吗？`,
    '确认删除',
    { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await deleteAdminTag(tag.id)
      ElMessage.success('标签已删除')
      loadData()
    } catch {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

onMounted(loadData)
</script>

<template>
  <div class="tag-mgmt">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">标签管理</h1>
        <p class="page-subtitle">管理博客文章标签</p>
      </div>
      <button class="btn-primary" @click="openCreate">
        <el-icon :size="18"><Plus /></el-icon>
        新建标签
      </button>
    </header>

    <!-- 标签列表 -->
    <div class="tags-container" v-loading="loading">
      <div v-if="tags.length === 0 && !loading" class="empty-state">
        <el-empty description="暂无标签" />
      </div>

      <div v-else class="tags-grid">
        <div
          v-for="tag in tags"
          :key="tag.id"
          class="tag-card"
        >
          <div class="tag-icon">
            <el-icon :size="24" color="#8b5cf6"><PriceTag /></el-icon>
          </div>
          <div class="tag-content">
            <h3 class="tag-name">{{ tag.name }}</h3>
            <code class="tag-slug">/tag/{{ tag.slug }}</code>
          </div>
          <div class="tag-stats">
            <span class="stat-value">{{ tag.postCount || 0 }}</span>
            <span class="stat-label">篇文章</span>
          </div>
          <div class="tag-actions">
            <button
              class="action-btn"
              title="编辑"
              @click="openEdit(tag)"
            >
              <el-icon :size="16"><Edit /></el-icon>
            </button>
            <button
              class="action-btn danger"
              title="删除"
              @click="confirmDelete(tag)"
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
      :title="editingId ? '编辑标签' : '新建标签'"
      width="500px"
      :close-on-click-modal="false"
      class="tag-dialog"
    >
      <el-form
        :model="form"
        :rules="rules"
        label-position="top"
        class="dialog-form"
      >
        <el-form-item label="标签名称" prop="name">
          <el-input
            v-model="form.name"
            placeholder="输入标签名称"
            size="large"
          />
        </el-form-item>
        <el-form-item label="URL 标识" prop="slug">
          <el-input
            v-model="form.slug"
            placeholder="url-slug"
            size="large"
          >
            <template #prepend>/tag/</template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <button class="btn-secondary" @click="dialogVisible = false">
            取消
          </button>
          <button class="btn-primary" :disabled="saving" @click="handleSave">
            <el-icon v-if="saving" class="is-loading"><Loading /></el-icon>
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.tag-mgmt {
  max-width: 1200px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32px;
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

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--primary-color);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary:hover {
  background: var(--primary-color-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  background: var(--bg-tertiary);
}

.tags-container {
  min-height: 400px;
}

.empty-state {
  padding: 80px 0;
}

.tags-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
}

.tag-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  transition: all 0.2s ease;
}

.tag-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.08);
  border-color: var(--primary-color-light);
}

.tag-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%);
  border-radius: 12px;
  flex-shrink: 0;
}

.tag-content {
  flex: 1;
  min-width: 0;
}

.tag-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.tag-slug {
  font-size: 0.85rem;
  color: var(--text-tertiary);
  background: var(--bg-secondary);
  padding: 2px 8px;
  border-radius: 4px;
}

.tag-stats {
  text-align: center;
  padding: 0 16px;
  border-left: 1px solid var(--border-color);
  border-right: 1px solid var(--border-color);
}

.stat-value {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--primary-color);
}

.stat-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.tag-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: var(--bg-secondary);
  color: var(--primary-color);
  border-color: var(--primary-color);
}

.action-btn.danger:hover {
  background: #fef2f2;
  color: #dc2626;
  border-color: #dc2626;
}

.dialog-form {
  padding: 20px 0;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

:deep(.tag-dialog .el-dialog__header) {
  padding: 24px 24px 0;
  margin: 0;
}

:deep(.tag-dialog .el-dialog__body) {
  padding: 0 24px;
}

:deep(.tag-dialog .el-dialog__footer) {
  padding: 16px 24px 24px;
}

:deep(.tag-dialog .el-form-item__label) {
  font-weight: 500;
  color: var(--text-primary);
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .tags-grid {
    grid-template-columns: 1fr;
  }

  .tag-card {
    flex-wrap: wrap;
  }

  .tag-stats {
    border: none;
    padding: 0;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .stat-value {
    font-size: 1rem;
  }
}
</style>
