<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'
import { getSeries } from '@/api/series'
import { createAdminSeries, updateAdminSeries, deleteAdminSeries } from '@/api/admin'
import type { Series } from '@/types'

const seriesList = ref<Series[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEditing = ref(false)
const formRef = ref()
const editingId = ref<string | null>(null)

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
    <div class="header">
      <h2>系列管理</h2>
      <el-button type="primary" :icon="Plus" @click="openCreate">新建系列</el-button>
    </div>

    <el-table v-loading="loading" :data="seriesList" stripe>
      <el-table-column prop="title" label="标题" min-width="200" />
      <el-table-column prop="slug" label="标识" width="150" />
      <el-table-column prop="postCount" label="文章数" width="80" align="center" />
      <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button size="small" :icon="Edit" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" :icon="Delete" @click="handleDelete(row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="dialogVisible"
      :title="isEditing ? '编辑系列' : '新建系列'"
      width="600px"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="系列标题" />
        </el-form-item>
        <el-form-item label="URL 标识" prop="slug">
          <el-input v-model="form.slug" placeholder="url-slug" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="系列描述" />
        </el-form-item>
        <el-form-item label="封面图片">
          <el-input v-model="form.coverImage" placeholder="封面图片 URL" />
        </el-form-item>
        <el-form-item label="排序权重">
          <el-input-number v-model="form.sortOrder" :min="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header h2 {
  margin: 0;
  font-size: 1.25rem;
}
</style>
