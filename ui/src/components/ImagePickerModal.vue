<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Picture, Link, Upload, Delete, Check, UploadFilled } from '@element-plus/icons-vue'
import { getImages, uploadImage, deleteImage, formatFileSize, type UploadedImage, type UploadConfig } from '@/api/upload'
import { getAdminUploadConfig } from '@/api/admin'
import {
  getImageUrlHistory,
  createImageUrlHistory,
  type ImageUrlHistory
} from '@/api/imageUrlHistory'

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
const proxyUrlInput = ref('')
const useProxy = ref(false)
const urlHistory = ref<ImageUrlHistory[]>([])
const urlHistoryLoading = ref(false)

// 默认代理URL
const DEFAULT_PROXY_URL = 'https://cdn.cdnjson.com/pic.html?url='

// 计算最终URL
const finalUrl = computed(() => {
  const imageUrl = urlInput.value.trim()
  if (!imageUrl) return ''
  const proxyUrl = proxyUrlInput.value.trim() || DEFAULT_PROXY_URL
  return useProxy.value ? proxyUrl + encodeURIComponent(imageUrl) : imageUrl
})

// 上传
const uploadLoading = ref(false)

// 上传配置
const uploadConfig = ref<UploadConfig | null>(null)
const configLoading = ref(false)

// 是否启用本地上传
const localUploadEnabled = computed(() => {
  return uploadConfig.value?.resourceProxy?.enabled ?? false
})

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
async function confirmSelect() {
  if (activeTab.value === 'uploaded' && selectedImage.value) {
    emit('select', selectedImage.value.url)
    visible.value = false
  } else if (activeTab.value === 'url' && urlInput.value) {
    const final = finalUrl.value
    // 保存到服务器历史记录
    await saveUrlHistory()
    emit('select', final)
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

// 加载URL历史记录
async function loadUrlHistory() {
  urlHistoryLoading.value = true
  try {
    const res = await getImageUrlHistory()
    if (res.success && res.data) {
      urlHistory.value = res.data
    }
  } catch (error) {
    console.error('加载URL历史记录失败:', error)
  } finally {
    urlHistoryLoading.value = false
  }
}

// 保存URL历史记录
async function saveUrlHistory() {
  if (!finalUrl.value) return
  try {
    await createImageUrlHistory({
      imageUrl: urlInput.value.trim(),
      proxyUrl: useProxy.value ? (proxyUrlInput.value.trim() || DEFAULT_PROXY_URL) : null,
      isProxy: useProxy.value,
      finalUrl: finalUrl.value
    })
    await loadUrlHistory()
  } catch (error) {
    console.error('保存URL历史记录失败:', error)
  }
}

// 从历史记录选择
function selectFromHistory(item: ImageUrlHistory) {
  urlInput.value = item.imageUrl
  proxyUrlInput.value = item.proxyUrl || ''
  useProxy.value = item.isProxy
}

// 清除历史记录
async function clearHistory() {
  try {
    // 这里可以调用清空API，但暂时只清空本地显示
    urlHistory.value = []
    ElMessage.success('历史记录已清除')
  } catch {
    ElMessage.error('清除失败')
  }
}

// 加载上传配置
async function loadUploadConfig() {
  configLoading.value = true
  try {
    const res = await getAdminUploadConfig()
    if (res.success) {
      uploadConfig.value = res.data
    }
  } catch {
    console.error('加载上传配置失败')
  } finally {
    configLoading.value = false
  }
}

// 监听对话框打开
watch(visible, (val) => {
  if (val) {
    loadImages()
    loadUrlHistory()
    loadUploadConfig()
    selectedImage.value = null
    urlInput.value = props.selectedUrl || ''
    proxyUrlInput.value = ''
    useProxy.value = false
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
    class="image-picker-dialog"
    align-center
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
          <!-- 图片URL输入 -->
          <el-input
            v-model="urlInput"
            placeholder="请输入图片URL"
            clearable
          >
            <template #prepend>图片URL</template>
          </el-input>

          <!-- 防盗链代理配置 -->
          <div class="proxy-config">
            <el-checkbox v-model="useProxy">使用代理（防盗链）</el-checkbox>
            <el-input
              v-if="useProxy"
              v-model="proxyUrlInput"
              placeholder="代理URL，留空使用默认"
              clearable
              class="proxy-input"
            >
              <template #prepend>代理</template>
            </el-input>
            <div v-if="useProxy" class="proxy-tip">
              默认代理: {{ DEFAULT_PROXY_URL }}
            </div>
          </div>

          <!-- 最终URL预览 -->
          <div v-if="finalUrl" class="final-url-preview">
            <div class="preview-label">最终URL:</div>
            <el-input
              v-model="finalUrl"
              readonly
              type="textarea"
              :rows="2"
              resize="none"
            />
          </div>

          <!-- 历史记录 -->
          <div v-loading="urlHistoryLoading" class="url-history">
            <div class="history-header">
              <span>历史记录 ({{ urlHistory.length }})</span>
              <el-button link type="primary" size="small" @click="clearHistory">
                清除
              </el-button>
            </div>
            <div v-if="urlHistory.length > 0" class="history-list">
              <div
                v-for="item in urlHistory"
                :key="item.id"
                class="history-item-card"
                :class="{ 'with-proxy': item.isProxy }"
                @click="selectFromHistory(item)"
              >
                <div class="history-url">{{ item.imageUrl }}</div>
                <div v-if="item.isProxy" class="history-proxy-badge">代理</div>
              </div>
            </div>
            <el-empty v-else description="暂无历史记录" :image-size="60" />
          </div>
        </div>
      </el-tab-pane>

      <!-- 本地上传（仅在启用资源代理时显示） -->
      <el-tab-pane v-if="localUploadEnabled" label="本地上传" name="local">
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
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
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
/* 弹窗全局样式覆盖 */
:deep(.image-picker-dialog) {
  border-radius: var(--radius-lg);
  overflow: hidden;
}

:deep(.image-picker-dialog .el-dialog__header) {
  padding: 20px 24px;
  margin: 0;
  border-bottom: 1px solid var(--border-color);
  background: linear-gradient(135deg, var(--bg-primary) 0%, var(--bg-secondary) 100%);
}

:deep(.image-picker-dialog .el-dialog__title) {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

:deep(.image-picker-dialog .el-dialog__body) {
  padding: 0;
  background: var(--bg-primary);
}

:deep(.image-picker-dialog .el-dialog__footer) {
  padding: 16px 24px;
  border-top: 1px solid var(--border-color);
  background: var(--bg-secondary);
}

:deep(.image-picker-dialog .el-dialog__headerbtn) {
  top: 20px;
  right: 20px;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

:deep(.image-picker-dialog .el-dialog__headerbtn:hover) {
  background: var(--bg-tertiary);
}

/* 标签页样式美化 */
:deep(.el-tabs__header) {
  margin: 0;
  padding: 0 24px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-color);
}

:deep(.el-tabs__nav-wrap) {
  margin-bottom: 0;
}

:deep(.el-tabs__item) {
  height: 48px;
  line-height: 48px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: all var(--transition-fast);
}

:deep(.el-tabs__item.is-active) {
  color: var(--primary-color);
  font-weight: 600;
}

:deep(.el-tabs__active-bar) {
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-hover));
}

:deep(.el-tabs__content) {
  padding: 20px 24px;
}

/* 图片网格 */
.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
  max-height: 400px;
  overflow-y: auto;
  padding: 4px;
}

.image-item {
  position: relative;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  transition: all var(--transition-normal);
  background: var(--bg-primary);
  box-shadow: var(--shadow-sm);
}

.image-item:hover {
  border-color: var(--primary-color);
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}

.image-item.selected {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light), var(--shadow-md);
}

.image-item img {
  width: 100%;
  height: 100px;
  object-fit: cover;
  display: block;
}

.image-info {
  padding: 10px 12px;
  background: var(--bg-primary);
}

.image-name {
  font-size: 13px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.image-size {
  font-size: 12px;
  color: var(--text-secondary);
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
  top: 8px;
  left: 8px;
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-hover) 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: var(--shadow-sm);
  animation: scaleIn 0.2s ease;
}

@keyframes scaleIn {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}

.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}

.url-input-section {
  padding: 20px;
}

/* 代理配置 */
.proxy-config {
  margin-top: 16px;
  padding: 20px;
  background: var(--bg-secondary);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
}

.proxy-input {
  margin-top: 12px;
}

.proxy-tip {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 最终URL预览 */
.final-url-preview {
  margin-top: 16px;
  padding: 16px;
  background: var(--primary-light);
  border-radius: var(--radius-md);
  border: 1px solid var(--primary-color);
  box-shadow: var(--shadow-sm);
}

.preview-label {
  font-size: 13px;
  color: var(--primary-color);
  margin-bottom: 8px;
  font-weight: 600;
}

/* 历史记录 */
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
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.history-item-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.history-item-card:hover {
  background: var(--bg-primary);
  border-color: var(--primary-color);
  box-shadow: var(--shadow-md);
  transform: translateX(4px);
}

.history-item-card.with-proxy {
  border-left: 4px solid var(--el-color-warning);
}

.history-url {
  flex: 1;
  font-size: 13px;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: 8px;
}

.history-proxy-badge {
  padding: 2px 8px;
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
  font-size: 11px;
  border-radius: 4px;
  font-weight: 500;
}
</style>
