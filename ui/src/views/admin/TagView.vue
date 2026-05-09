<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getTags } from '@/api/tags'
import { createAdminTag, updateAdminTag, deleteAdminTag } from '@/api/admin'
import { Edit, Delete, Plus } from '@element-plus/icons-vue'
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
    <div class="page-header">
      <h2 class="page-title">标签管理</h2>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        新建标签
      </el-button>
    </div>

    <el-card shadow="never" v-loading="loading">
      <el-table :data="tags" stripe style="width: 100%">
        <el-table-column prop="name" label="名称" width="200" />
        <el-table-column prop="slug" label="URL 标识" width="250">
          <template #default="{ row }">
            <code>/tag/{{ row.slug }}</code>
          </template>
        </el-table-column>
        <el-table-column prop="postCount" label="文章数" width="120" align="center" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="openEdit(row)">
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
            <el-button text type="danger" size="small" @click="confirmDelete(row)">
              <el-icon><Delete /></el-icon> 删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-empty v-if="!loading && tags.length === 0" description="暂无标签" />
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑标签' : '新建标签'"
      width="450px"
    >
      <el-form
        :model="form"
        :rules="rules"
        label-position="top"
      >
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="标签名称" />
        </el-form-item>
        <el-form-item label="URL 标识" prop="slug">
          <el-input v-model="form.slug" placeholder="url-slug" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.tag-mgmt {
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

code {
  background: var(--el-fill-color-light, #f5f7fa);
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 0.85rem;
}
</style>
