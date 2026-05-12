<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, InfoFilled, Picture, Check, Loading, Camera, Film, Lightning, Crop, Document, DocumentCopy } from '@element-plus/icons-vue'
import { getAdminUploadConfig, updateAdminUploadConfig, type UploadConfig } from '@/api/admin'

// 加载状态
const loading = ref(false)
const saving = ref(false)

// 表单数据
const form = reactive<UploadConfig>({
  allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  maxFileSizeMB: 5,
  defaultImageUrl: '',
  imageBaseUrl: '/uploads/images',
  enableLocalStorage: true
})

// 原始数据（用于重置）
const originalForm = ref<UploadConfig | null>(null)

// 允许的图片类型选项
const imageTypeOptions = [
  { label: 'JPEG', value: 'image/jpeg', icon: 'Picture' },
  { label: 'PNG', value: 'image/png', icon: 'Picture' },
  { label: 'GIF', value: 'image/gif', icon: 'Film' },
  { label: 'WebP', value: 'image/webp', icon: 'Lightning' },
  { label: 'SVG', value: 'image/svg+xml', icon: 'Crop' },
  { label: 'BMP', value: 'image/bmp', icon: 'Camera' },
  { label: 'TIFF', value: 'image/tiff', icon: 'DocumentCopy' }
]

// 表单引用
const formRef = ref()

// 表单验证规则
const rules = {
  maxFileSizeMB: [
    { required: true, message: '请输入最大文件大小', trigger: 'blur' },
    { type: 'number', min: 1, max: 100, message: '文件大小必须在 1-100 MB 之间', trigger: 'blur' }
  ],
  defaultImageUrl: [
    { required: true, message: '请输入默认图片 URL', trigger: 'blur' },
    { type: 'url', message: '请输入有效的 URL', trigger: 'blur' }
  ],
  imageBaseUrl: [
    { required: true, message: '请输入图片基础 URL', trigger: 'blur' }
  ]
}

// 加载配置
async function loadConfig() {
  loading.value = true
  try {
    const res = await getAdminUploadConfig()
    if (res.success) {
      Object.assign(form, res.data)
      originalForm.value = JSON.parse(JSON.stringify(res.data))
    } else {
      ElMessage.error('获取配置失败')
    }
  } catch {
    ElMessage.error('获取配置失败')
  } finally {
    loading.value = false
  }
}

// 保存配置
async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const res = await updateAdminUploadConfig({
      allowedTypes: form.allowedTypes,
      maxFileSizeMB: form.maxFileSizeMB,
      defaultImageUrl: form.defaultImageUrl,
      imageBaseUrl: form.imageBaseUrl,
      enableLocalStorage: form.enableLocalStorage
    })

    if (res.success) {
      ElMessage.success('配置已保存')
      originalForm.value = JSON.parse(JSON.stringify(form))
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

// 重置配置
async function handleReset() {
  try {
    await ElMessageBox.confirm(
      '确定要重置为默认配置吗？这将恢复系统初始设置。',
      '确认重置',
      {
        type: 'warning',
        confirmButtonText: '重置',
        cancelButtonText: '取消'
      }
    )

    const defaultConfig: Partial<UploadConfig> = {
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxFileSizeMB: 5,
      defaultImageUrl: 'https://uapis.cn/api/v1/image/bing-daily?random=true',
      imageBaseUrl: '/uploads/images',
      enableLocalStorage: true
    }

    saving.value = true
    const res = await updateAdminUploadConfig(defaultConfig)

    if (res.success) {
      ElMessage.success('已重置为默认配置')
      await loadConfig()
    } else {
      ElMessage.error(res.message || '重置失败')
    }
  } catch {
    // 取消重置
  } finally {
    saving.value = false
  }
}

// 刷新配置
async function handleRefresh() {
  await loadConfig()
  ElMessage.success('配置已刷新')
}

onMounted(() => {
  loadConfig()
})
</script>

<template>
  <div class="upload-config">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">上传配置</h1>
        <p class="page-subtitle">管理图片上传设置和限制</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary" @click="handleRefresh" :disabled="loading">
          <el-icon><Refresh /></el-icon>
          刷新
        </button>
        <button class="btn-secondary" @click="handleReset" :disabled="saving">
          重置默认
        </button>
        <button class="btn-primary" @click="handleSave" :disabled="saving">
          <el-icon v-if="saving" class="is-loading"><Loading /></el-icon>
          <el-icon v-else><Check /></el-icon>
          {{ saving ? '保存中...' : '保存配置' }}
        </button>
      </div>
    </header>

    <div class="config-grid">
      <!-- 配置表单 -->
      <div class="config-main">
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="config-form"
          v-loading="loading"
        >
          <!-- 允许的图片类型 -->
          <div class="form-section">
            <h3 class="section-title">
              <el-icon><Picture /></el-icon>
              允许的图片类型
            </h3>
            <p class="section-desc">选中允许上传的图片格式，未选中的类型将被拒绝上传</p>
            <div class="type-grid">
              <label
                v-for="option in imageTypeOptions"
                :key="option.value"
                class="type-checkbox"
                :class="{ checked: form.allowedTypes.includes(option.value) }"
              >
                <input
                  type="checkbox"
                  :value="option.value"
                  v-model="form.allowedTypes"
                  class="checkbox-input"
                />
                <el-icon class="checkbox-icon"><component :is="option.icon" /></el-icon>
                <span class="checkbox-label">{{ option.label }}</span>
                <el-icon v-if="form.allowedTypes.includes(option.value)" class="check-icon">
                  <Check />
                </el-icon>
              </label>
            </div>
          </div>

          <!-- 最大文件大小 -->
          <div class="form-section">
            <h3 class="section-title">最大文件大小</h3>
            <p class="section-desc">单个文件的最大允许大小，范围 1-100 MB</p>
            <div class="slider-wrapper">
              <el-slider
                v-model="form.maxFileSizeMB"
                :min="1"
                :max="100"
                :step="1"
                show-input
              />
              <span class="slider-value">{{ form.maxFileSizeMB }} MB</span>
            </div>
          </div>

          <!-- 图片 URL 设置 -->
          <div class="form-section">
            <h3 class="section-title">图片 URL 设置</h3>
            <el-form-item label="默认图片 URL" prop="defaultImageUrl">
              <el-input
                v-model="form.defaultImageUrl"
                placeholder="https://example.com/default-image.jpg"
                clearable
              />
              <p class="field-hint">当文章没有封面图时显示的默认图片</p>
            </el-form-item>
            <el-form-item label="图片基础 URL" prop="imageBaseUrl">
              <el-input
                v-model="form.imageBaseUrl"
                placeholder="/uploads/images"
                clearable
              />
              <p class="field-hint">上传图片的访问路径前缀，通常不需要修改</p>
            </el-form-item>
          </div>

          <!-- 本地存储开关 -->
          <div class="form-section">
            <h3 class="section-title">存储设置</h3>
            <div class="toggle-wrapper">
              <div class="toggle-info">
                <span class="toggle-label">本地存储</span>
                <span class="toggle-desc">关闭后将禁用本地图片上传功能</span>
              </div>
              <el-switch
                v-model="form.enableLocalStorage"
                active-text="开启"
                inactive-text="关闭"
                size="large"
              />
            </div>
          </div>
        </el-form>
      </div>

      <!-- 预览卡片 -->
      <div class="config-sidebar">
        <div class="preview-card">
          <h3 class="preview-title">当前配置预览</h3>
          <div class="preview-content">
            <div class="preview-item">
              <span class="preview-label">允许类型</span>
              <div class="preview-types">
                <span
                  v-for="type in form.allowedTypes"
                  :key="type"
                  class="type-tag"
                >
                  {{ type.replace('image/', '').toUpperCase() }}
                </span>
              </div>
            </div>
            <div class="preview-item">
              <span class="preview-label">最大文件大小</span>
              <span class="preview-value">{{ form.maxFileSizeMB }} MB</span>
            </div>
            <div class="preview-item">
              <span class="preview-label">图片基础 URL</span>
              <code class="preview-code">{{ form.imageBaseUrl }}</code>
            </div>
            <div class="preview-item">
              <span class="preview-label">本地存储</span>
              <span
                class="preview-status"
                :class="form.enableLocalStorage ? 'enabled' : 'disabled'"
              >
                {{ form.enableLocalStorage ? '已开启' : '已关闭' }}
              </span>
            </div>
          </div>
        </div>

        <div class="preview-card image-preview">
          <h3 class="preview-title">默认图片预览</h3>
          <el-image
            :src="form.defaultImageUrl"
            class="default-image"
            fit="cover"
          >
            <template #error>
              <div class="image-error">
                <el-icon :size="32"><InfoFilled /></el-icon>
                <span>图片加载失败</span>
              </div>
            </template>
          </el-image>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.upload-config {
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

.btn-primary:hover:not(:disabled) {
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

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.config-grid {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 24px;
}

.config-main {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 24px;
}

.form-section {
  margin-bottom: 32px;
}

.form-section:last-child {
  margin-bottom: 0;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.section-desc {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin: 0 0 16px 0;
}

.type-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}

.type-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: var(--bg-secondary);
  border: 2px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.type-checkbox:hover {
  background: var(--bg-tertiary);
}

.type-checkbox.checked {
  background: rgba(59, 130, 246, 0.1);
  border-color: var(--primary-color);
}

.checkbox-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.checkbox-icon {
  font-size: 1.2rem;
}

.checkbox-label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-primary);
}

.check-icon {
  position: absolute;
  top: 8px;
  right: 8px;
  color: var(--primary-color);
  font-size: 0.8rem;
}

.slider-wrapper {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 16px;
  background: var(--bg-secondary);
  border-radius: 10px;
}

.slider-wrapper :deep(.el-slider) {
  flex: 1;
}

.slider-value {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--primary-color);
  min-width: 60px;
  text-align: right;
}

.field-hint {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin: 8px 0 0 0;
}

.toggle-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  background: var(--bg-secondary);
  border-radius: 10px;
}

.toggle-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toggle-label {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.toggle-desc {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.config-sidebar {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.preview-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 20px;
}

.preview-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 16px 0;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-color);
}

.preview-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.preview-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.preview-label {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.preview-value {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.preview-types {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.type-tag {
  padding: 4px 10px;
  background: var(--bg-secondary);
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.preview-code {
  font-family: 'SF Mono', monospace;
  font-size: 0.85rem;
  color: var(--text-primary);
  background: var(--bg-secondary);
  padding: 8px 12px;
  border-radius: 6px;
}

.preview-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 500;
  width: fit-content;
}

.preview-status.enabled {
  background: #d1fae5;
  color: #065f46;
}

.preview-status.disabled {
  background: #fee2e2;
  color: #991b1b;
}

.image-preview .default-image {
  width: 100%;
  height: 200px;
  border-radius: 10px;
}

.image-error {
  width: 100%;
  height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: var(--bg-secondary);
  border-radius: 10px;
  color: var(--text-secondary);
  gap: 8px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
  color: var(--text-primary);
}

@media (max-width: 1024px) {
  .config-grid {
    grid-template-columns: 1fr;
  }

  .config-sidebar {
    flex-direction: row;
  }

  .preview-card {
    flex: 1;
  }
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
    flex-wrap: wrap;
  }

  .type-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .config-sidebar {
    flex-direction: column;
  }

  .toggle-wrapper {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }
}
</style>
