<script setup lang="ts">
import { ref } from 'vue'
import { Plus, Delete, ZoomIn } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { UploadFile, UploadRawFile } from 'element-plus'

interface Props {
  modelValue?: string
  multiple?: boolean
  limit?: number
  maxSize?: number // MB
}

interface Emits {
  (e: 'update:modelValue', value: string): void
  (e: 'change', value: string | string[]): void
  (e: 'success', url: string): void
  (e: 'error', error: Error): void
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  multiple: false,
  limit: 1,
  maxSize: 5
})

const emit = defineEmits<Emits>()

const uploadUrl = import.meta.env.VITE_API_BASE_URL + '/upload/image'
const uploadHeaders = {
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`
}

const fileList = ref<UploadFile[]>([])
const previewUrl = ref('')
const previewVisible = ref(false)
const uploading = ref(false)

// 上传前验证
function beforeUpload(file: UploadRawFile) {
  const isImage = file.type.startsWith('image/')
  const isLtSize = file.size / 1024 / 1024 < props.maxSize

  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLtSize) {
    ElMessage.error(`图片大小不能超过 ${props.maxSize}MB!`)
    return false
  }
  return true
}

// 上传成功
function handleSuccess(response: { success: boolean; data?: { url: string }; error?: string }) {
  uploading.value = false
  if (response.success && response.data?.url) {
    emit('update:modelValue', response.data.url)
    emit('change', response.data.url)
    emit('success', response.data.url)
    ElMessage.success('上传成功')
  } else {
    ElMessage.error(response.error || '上传失败')
    emit('error', new Error(response.error || '上传失败'))
  }
}

// 上传失败
function handleError(error: { message?: string }) {
  uploading.value = false
  const message = error?.message || '上传失败，请检查网络连接'
  ElMessage.error(message)
  emit('error', new Error(message))
}

// 移除图片
function handleRemove() {
  emit('update:modelValue', '')
  emit('change', '')
}

// 预览图片
function handlePreview(file: UploadFile) {
  previewUrl.value = file.url || props.modelValue
  previewVisible.value = true
}

// 上传进度
function handleProgress() {
  uploading.value = true
}
</script>

<template>
  <div class="image-upload">
    <el-upload
      :action="uploadUrl"
      :headers="uploadHeaders"
      :file-list="fileList"
      :limit="limit"
      :multiple="multiple"
      :before-upload="beforeUpload"
      :on-success="handleSuccess"
      :on-error="handleError"
      :on-remove="handleRemove"
      :on-preview="handlePreview"
      :on-progress="handleProgress"
      :show-file-list="false"
      class="upload-component"
      name="file"
    >
      <!-- 上传按钮 -->
      <div v-if="!modelValue" class="upload-trigger">
        <el-icon class="upload-icon"><Plus /></el-icon>
        <div class="upload-text">
          <span>点击上传</span>
          <span class="upload-hint">支持 JPG、PNG、GIF、WebP</span>
          <span class="upload-hint">最大 {{ maxSize }}MB</span>
        </div>
      </div>

      <!-- 已上传图片预览 -->
      <div v-else class="upload-preview">
        <img :src="modelValue" alt="预览" />
        <div class="preview-actions">
          <span class="preview-action" @click.stop="handlePreview({ url: modelValue } as UploadFile)">
            <el-icon><ZoomIn /></el-icon>
          </span>
          <span class="preview-action" @click.stop="handleRemove">
            <el-icon><Delete /></el-icon>
          </span>
        </div>
      </div>
    </el-upload>

    <!-- 上传中状态 -->
    <div v-if="uploading" class="upload-loading">
      <el-icon class="is-loading"><Loading /></el-icon>
      <span>上传中...</span>
    </div>

    <!-- 图片预览对话框 -->
    <el-dialog v-model="previewVisible" title="图片预览" width="60%" align-center>
      <img :src="previewUrl" alt="预览" style="width: 100%;" />
    </el-dialog>
  </div>
</template>

<style scoped>
.image-upload {
  display: inline-block;
}

.upload-component :deep(.el-upload) {
  border: 2px dashed var(--el-border-color);
  border-radius: 8px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
  width: 200px;
  height: 200px;
}

.upload-component :deep(.el-upload:hover) {
  border-color: var(--el-color-primary);
}

.upload-trigger {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
}

.upload-icon {
  font-size: 32px;
  margin-bottom: 12px;
}

.upload-text {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.upload-hint {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.upload-preview {
  width: 100%;
  height: 100%;
  position: relative;
}

.upload-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-actions {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  gap: 12px;
  opacity: 0;
  transition: opacity 0.3s;
}

.upload-preview:hover .preview-actions {
  opacity: 1;
}

.preview-action {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  cursor: pointer;
  transition: background 0.3s;
}

.preview-action:hover {
  background: rgba(0, 0, 0, 0.8);
}

.upload-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 12px;
  color: var(--el-color-primary);
}
</style>
