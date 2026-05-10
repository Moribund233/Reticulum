<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh, Picture } from '@element-plus/icons-vue'
import { getImages, uploadImage, deleteImage, syncImages, formatFileSize, type UploadedImage, type SyncResult } from '@/api/upload'
import ImagePickerModal from '@/components/ImagePickerModal.vue'

// 图片列表
const images = ref<UploadedImage[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 同步状态
const syncing = ref(false)
const lastSyncResult = ref<SyncResult | null>(null)

// 图片选择器
const pickerVisible = ref(false)

// 统计信息
const totalSize = computed(() => {
  return images.value.reduce((sum, img) => sum + img.sizeBytes, 0)
})

// 加载图片列表
async function loadImages(page = 1) {
  loading.value = true
  try {
    const res = await getImages(page, pageSize.value)
    if (res.success) {
      images.value = res.data
      total.value = res.pagination.total
      currentPage.value = res.pagination.page
    }
  } catch {
    ElMessage.error('加载图片列表失败')
  } finally {
    loading.value = false
  }
}

// 处理页码变化
function handlePageChange(page: number) {
  loadImages(page)
}

// 处理文件上传
async function handleFileChange(file: File) {
  try {
    const res = await uploadImage(file)
    if (res.success) {
      ElMessage.success('上传成功')
      await loadImages(1)
    } else {
      ElMessage.error(res.message || '上传失败')
    }
  } catch {
    ElMessage.error('上传失败')
  }
}

// 删除图片
async function handleDelete(image: UploadedImage) {
  try {
    await ElMessageBox.confirm(
      `确定要删除图片 "${image.originalName}" 吗？`,
      '确认删除',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      }
    )

    const res = await deleteImage(image.filename)
    if (res.success) {
      ElMessage.success('删除成功')
      await loadImages(currentPage.value)
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch {
    // 取消删除
  }
}

// 同步文件系统与数据库
async function handleSync() {
  syncing.value = true
  try {
    const res = await syncImages()
    if (res.success) {
      lastSyncResult.value = res.data
      ElMessage.success(`同步完成：新增 ${res.data.added} 条，清理 ${res.data.removed} 条`)
      await loadImages(1)
    } else {
      ElMessage.error(res.message || '同步失败')
    }
  } catch {
    ElMessage.error('同步失败')
  } finally {
    syncing.value = false
  }
}

// 复制URL到剪贴板
async function copyUrl(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    ElMessage.success('URL已复制')
  } catch {
    ElMessage.error('复制失败')
  }
}

// 打开图片选择器
// function openPicker() {
//   pickerVisible.value = true
// }

// 处理图片选择
function handleImageSelect(url: string) {
  copyUrl(url)
}

onMounted(() => {
  loadImages()
})
</script>

<template>
  <div class="image-manager">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>图片管理</h2>
      <div class="header-actions">
        <el-button :icon="Refresh" :loading="syncing" @click="handleSync">
          同步
        </el-button>
        <el-upload
          action=""
          :auto-upload="false"
          :show-file-list="false"
          :on-change="(file: any) => handleFileChange(file.raw)"
          accept="image/*"
        >
          <el-button type="primary" :icon="Plus">
            上传图片
          </el-button>
        </el-upload>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <el-card class="stat-card">
        <div class="stat-value">{{ images.length }}</div>
        <div class="stat-label">图片数量</div>
      </el-card>
      <el-card class="stat-card">
        <div class="stat-value">{{ formatFileSize(totalSize) }}</div>
        <div class="stat-label">总大小</div>
      </el-card>
      <el-card v-if="lastSyncResult" class="stat-card">
        <div class="stat-value">+{{ lastSyncResult.added }}/-{{ lastSyncResult.removed }}</div>
        <div class="stat-label">上次同步</div>
      </el-card>
    </div>

    <!-- 图片表格 -->
    <el-card class="table-card">
      <el-table
        v-loading="loading"
        :data="images"
        style="width: 100%"
      >
        <!-- 缩略图 -->
        <el-table-column label="预览" width="100">
          <template #default="{ row }">
            <el-image
              :src="row.url"
              :preview-src-list="[row.url]"
              fit="cover"
              style="width: 60px; height: 60px; border-radius: 4px; cursor: pointer"
            >
              <template #error>
                <div class="image-error">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
          </template>
        </el-table-column>

        <!-- 文件名 -->
        <el-table-column label="文件名" min-width="200">
          <template #default="{ row }">
            <div class="filename-wrapper">
              <div class="original-name" :title="row.originalName">
                {{ row.originalName }}
              </div>
              <div class="filename">{{ row.filename }}</div>
            </div>
          </template>
        </el-table-column>

        <!-- 类型 -->
        <el-table-column label="类型" width="120">
          <template #default="{ row }">
            <el-tag size="small">{{ row.mimeType }}</el-tag>
          </template>
        </el-table-column>

        <!-- 大小 -->
        <el-table-column label="大小" width="100">
          <template #default="{ row }">
            {{ formatFileSize(row.sizeBytes) }}
          </template>
        </el-table-column>

        <!-- 上传时间 -->
        <el-table-column label="上传时间" width="180">
          <template #default="{ row }">
            {{ new Date(row.createdAt).toLocaleString() }}
          </template>
        </el-table-column>

        <!-- 操作 -->
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              size="small"
              @click="copyUrl(row.url)"
            >
              复制URL
            </el-button>
            <el-button
              link
              type="danger"
              size="small"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 图片选择器 -->
    <ImagePickerModal
      v-model="pickerVisible"
      @select="handleImageSelect"
    />
  </div>
</template>

<style scoped>
.image-manager {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: var(--el-color-primary);
  line-height: 1.2;
}

.stat-label {
  font-size: 14px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.table-card {
  margin-top: 20px;
}

.filename-wrapper {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.original-name {
  font-weight: 500;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filename {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-family: monospace;
}

.image-error {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-fill-color-light);
  border-radius: 4px;
  color: var(--el-text-color-secondary);
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
