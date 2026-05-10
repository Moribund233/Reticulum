<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Picture, Link, Upload, Delete } from '@element-plus/icons-vue'
import { getImages, uploadImage, deleteImage, formatFileSize, type UploadedImage } from '@/api/upload'

const props = defineProps<{
  modelValue: boolean
  selectedUrl?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'select': [url: string]
}>()

// 标签页
const activeTab = ref('uploaded')

// 已上传图片列表
const images = ref<UploadedImage[]>([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)

// 选中的图片
const selectedImage = ref<UploadedImage | null>(null)

// URL输入
const urlInput = ref('')
const urlHistory = ref<string[]>([])

// 上传
const uploadLoading = ref(false)

// 对话框可见性
const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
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

// 选择图片
function selectImage(image: UploadedImage) {
  selectedImage.value = image
}

// 确认选择
function confirmSelect() {
  if (activeTab.value === 'uploaded' && selectedImage.value) {
    emit('select', selectedImage.value.url)
    visible.value = false
  } else if (activeTab.value === 'url' && urlInput.value) {
    // 添加到历史记录
    addToHistory(urlInput.value)
    emit('select', urlInput.value)
    visible.value = false
  }
}

// 处理文件上传
async function handleFileChange(file: File) {
  uploadLoading.value = true
  try {
    const res = await uploadImage(file)
    if (res.success) {
      ElMessage.success('上传成功')
      // 切换到已上传标签并刷新列表
      activeTab.value = 'uploaded'
      await loadImages(1)
      // 自动选中新上传的图片
      selectedImage.value = res.data
    } else {
      ElMessage.error(res.message || '上传失败')
    }
  } catch {
    ElMessage.error('上传失败')
  } finally {
    uploadLoading.value = false
  }
}

// 删除图片
async function handleDelete(image: UploadedImage, event: Event) {
  event.stopPropagation()
  try {
    const res = await deleteImage(image.filename)
    if (res.success) {
      ElMessage.success('删除成功')
      // 如果删除的是当前选中的，清空选择
      if (selectedImage.value?.id === image.id) {
        selectedImage.value = null
      }
      await loadImages(currentPage.value)
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch {
    ElMessage.error('删除失败')
  }
}

// 添加到历史记录
function addToHistory(url: string) {
  const history = urlHistory.value.filter(u => u !== url)
  history.unshift(url)
  urlHistory.value = history.slice(0, 10) // 只保留最近10条
  localStorage.setItem('imageUrlHistory', JSON.stringify(urlHistory.value))
}

// 从历史记录选择
function selectFromHistory(url: string) {
  urlInput.value = url
}

// 清除历史记录
function clearHistory() {
  urlHistory.value = []
  localStorage.removeItem('imageUrlHistory')
}

// 加载历史记录
function loadHistory() {
  const saved = localStorage.getItem('imageUrlHistory')
  if (saved) {
    try {
      urlHistory.value = JSON.parse(saved)
    } catch {
      urlHistory.value = []
    }
  }
}

// 监听对话框打开
watch(visible, (val) => {
  if (val) {
    loadImages()
    loadHistory()
    selectedImage.value = null
    urlInput.value = props.selectedUrl || ''
  }
})

// 监听标签页切换
watch(activeTab, (val) => {
  if (val === 'uploaded') {
    loadImages()
  }
})
</script>

<template>
  <el-dialog
    v-model="visible"
    title="选择图片"
    width="800px"
    :close-on-click-modal="false"
  >
    <el-tabs v-model="activeTab">
      <!-- 已上传图片 -->
      <el-tab-pane label="已上传" name="uploaded">
        <template #label>
          <el-icon><Picture /></el-icon>
          <span>已上传</span>
        </template>

        <div v-loading="loading" class="image-grid">
          <div
            v-for="image in images"
            :key="image.id"
            class="image-item"
            :class="{ selected: selectedImage?.id === image.id }"
            @click="selectImage(image)"
          >
            <img :src="image.url" :alt="image.originalName">
            <div class="image-info">
              <div class="image-name" :title="image.originalName">
                {{ image.originalName }}
              </div>
              <div class="image-size">{{ formatFileSize(image.sizeBytes) }}</div>
            </div>
            <div class="image-actions">
              <el-button
                type="danger"
                size="small"
                circle
                @click="handleDelete(image, $event)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
            <div v-if="selectedImage?.id === image.id" class="selected-indicator">
              <el-icon><Check /></el-icon>
            </div>
          </div>
        </div>

        <!-- 空状态 -->
        <el-empty v-if="!loading && images.length === 0" description="暂无图片" />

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
      </el-tab-pane>

      <!-- URL输入 -->
      <el-tab-pane label="URL输入" name="url">
        <template #label>
          <el-icon><Link /></el-icon>
          <span>URL输入</span>
        </template>

        <div class="url-input-section">
          <el-input
            v-model="urlInput"
            placeholder="请输入图片URL"
            clearable
          >
            <template #prepend>URL</template>
          </el-input>

          <!-- 历史记录 -->
          <div v-if="urlHistory.length > 0" class="url-history">
            <div class="history-header">
              <span>历史记录</span>
              <el-button link type="primary" size="small" @click="clearHistory">
                清除
              </el-button>
            </div>
            <div class="history-list">
              <el-tag
                v-for="url in urlHistory"
                :key="url"
                class="history-item"
                @click="selectFromHistory(url)"
              >
                {{ url.length > 40 ? url.slice(0, 40) + '...' : url }}
              </el-tag>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 本地上传 -->
      <el-tab-pane label="本地上传" name="local">
        <template #label>
          <el-icon><Upload /></el-icon>
          <span>本地上传</span>
        </template>

        <el-upload
          drag
          action=""
          :auto-upload="false"
          :show-file-list="false"
          :on-change="(file: any) => handleFileChange(file.raw)"
          accept="image/*"
          v-loading="uploadLoading"
        >
          <el-icon class="el-icon--upload"><upload-filled /></el-icon>
          <div class="el-upload__text">
            拖拽文件到此处或 <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              支持 JPG、PNG、GIF、WebP 格式，最大 5MB
            </div>
          </template>
        </el-upload>
      </el-tab-pane>
    </el-tabs>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :disabled="(activeTab === 'uploaded' && !selectedImage) || (activeTab === 'url' && !urlInput)"
        @click="confirmSelect"
      >
        确认选择
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
  padding: 4px;
}

.image-item {
  position: relative;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s;
}

.image-item:hover {
  border-color: var(--el-color-primary);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.image-item.selected {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-5);
}

.image-item img {
  width: 100%;
  height: 100px;
  object-fit: cover;
  display: block;
}

.image-info {
  padding: 8px;
  background: var(--el-bg-color);
}

.image-name {
  font-size: 12px;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.image-size {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.image-actions {
  position: absolute;
  top: 4px;
  right: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.image-item:hover .image-actions {
  opacity: 1;
}

.selected-indicator {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 24px;
  height: 24px;
  background: var(--el-color-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}

.url-input-section {
  padding: 20px;
}

.url-history {
  margin-top: 20px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.history-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.history-item {
  cursor: pointer;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-item:hover {
  color: var(--el-color-primary);
}
</style>
