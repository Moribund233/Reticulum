<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh, Picture, Search, Delete, CopyDocument } from '@element-plus/icons-vue'
import { getImages, uploadImage, deleteImage, syncImages, formatFileSize, type UploadedImage, type SyncResult } from '@/api/upload'
import ImagePickerModal from '@/components/ImagePickerModal.vue'

// 图片列表
const images = ref<UploadedImage[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)
const searchQuery = ref('')

// 同步状态
const syncing = ref(false)
const lastSyncResult = ref<SyncResult | null>(null)

// 图片选择器
const pickerVisible = ref(false)

// 过滤后的图片
const filteredImages = computed(() => {
  if (!searchQuery.value) return images.value
  const query = searchQuery.value.toLowerCase()
  return images.value.filter(img =>
    img.originalName.toLowerCase().includes(query) ||
    img.filename.toLowerCase().includes(query)
  )
})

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
    <header class="page-header">
      <div>
        <h1 class="page-title">图片管理</h1>
        <p class="page-subtitle">管理上传的图片资源</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary" :disabled="syncing" @click="handleSync">
          <el-icon v-if="syncing" class="is-loading"><Refresh /></el-icon>
          <el-icon v-else><Refresh /></el-icon>
          {{ syncing ? '同步中...' : '同步' }}
        </button>
        <el-upload
          action=""
          :auto-upload="false"
          :show-file-list="false"
          :on-change="(file: any) => handleFileChange(file.raw)"
          accept="image/*"
        >
          <button class="btn-primary">
            <el-icon><Plus /></el-icon>
            上传图片
          </button>
        </el-upload>
      </div>
    </header>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">
          <el-icon :size="24"><Picture /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">{{ total }}</span>
          <span class="stat-label">图片数量</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">
          <el-icon :size="24"><CopyDocument /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">{{ formatFileSize(totalSize) }}</span>
          <span class="stat-label">总大小</span>
        </div>
      </div>
      <div v-if="lastSyncResult" class="stat-card">
        <div class="stat-icon purple">
          <el-icon :size="24"><Refresh /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">+{{ lastSyncResult.added }}/-{{ lastSyncResult.removed }}</span>
          <span class="stat-label">上次同步</span>
        </div>
      </div>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <div class="search-input-wrapper">
        <el-icon :size="18" class="search-icon"><Search /></el-icon>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索图片..."
          class="search-input"
        />
      </div>
    </div>

    <!-- 图片网格 -->
    <div class="images-container" v-loading="loading">
      <div v-if="filteredImages.length === 0 && !loading" class="empty-state">
        <el-empty :description="searchQuery ? '未找到匹配的图片' : '暂无图片'" />
      </div>

      <div v-else class="images-grid">
        <div
          v-for="image in filteredImages"
          :key="image.filename"
          class="image-card"
        >
          <div class="image-preview">
            <el-image
              :src="image.url"
              :preview-src-list="[image.url]"
              fit="cover"
              class="preview-img"
            >
              <template #error>
                <div class="image-error">
                  <el-icon :size="32"><Picture /></el-icon>
                </div>
              </template>
            </el-image>
            <div class="image-overlay">
              <button class="overlay-btn" @click="copyUrl(image.url)" title="复制URL">
                <el-icon><CopyDocument /></el-icon>
              </button>
              <button class="overlay-btn delete" @click="handleDelete(image)" title="删除">
                <el-icon><Delete /></el-icon>
              </button>
            </div>
          </div>
          <div class="image-info">
            <p class="image-name" :title="image.originalName">{{ image.originalName }}</p>
            <div class="image-meta">
              <span class="image-type">{{ image.mimeType?.split('/')?.[1]?.toUpperCase() || 'UNKNOWN' }}</span>
              <span class="image-size">{{ formatFileSize(image.sizeBytes) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="total > pageSize" class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next"
          @current-change="handlePageChange"
        />
      </div>
    </div>

    <!-- 图片选择器 -->
    <ImagePickerModal
      v-model="pickerVisible"
      @select="handleImageSelect"
    />
  </div>
</template>

<style scoped>
.image-manager {
  max-width: 1400px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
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

.header-actions {
  display: flex;
  gap: 12px;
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

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-tertiary);
}

.btn-secondary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
}

.stat-icon.blue {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #2563eb;
}

.stat-icon.green {
  background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
  color: #059669;
}

.stat-icon.purple {
  background: linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%);
  color: #7c3aed;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.search-bar {
  margin-bottom: 24px;
}

.search-input-wrapper {
  position: relative;
  max-width: 400px;
}

.search-icon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-tertiary);
}

.search-input {
  width: 100%;
  padding: 12px 16px 12px 48px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  font-size: 0.95rem;
  color: var(--text-primary);
  transition: all 0.2s ease;
}

.search-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.search-input::placeholder {
  color: var(--text-tertiary);
}

.images-container {
  min-height: 400px;
}

.empty-state {
  padding: 80px 0;
}

.images-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}

.image-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.2s ease;
}

.image-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.1);
}

.image-preview {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-error {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-secondary);
  color: var(--text-tertiary);
}

.image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.image-card:hover .image-overlay {
  opacity: 1;
}

.overlay-btn {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: none;
  border-radius: 50%;
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.overlay-btn:hover {
  transform: scale(1.1);
  background: var(--primary-color);
  color: white;
}

.overlay-btn.delete:hover {
  background: #dc2626;
}

.image-info {
  padding: 12px 16px;
}

.image-name {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.image-meta {
  display: flex;
  gap: 12px;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.image-type {
  padding: 2px 8px;
  background: var(--bg-secondary);
  border-radius: 4px;
  font-weight: 500;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--border-color);
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
  }

  .search-input-wrapper {
    max-width: 100%;
  }

  .images-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .image-overlay {
    opacity: 1;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.7) 0%, transparent 50%);
    align-items: flex-end;
    padding-bottom: 12px;
  }
}
</style>
