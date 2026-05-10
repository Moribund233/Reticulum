<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Setting, Refresh, InfoFilled } from '@element-plus/icons-vue'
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
  { label: 'JPEG', value: 'image/jpeg' },
  { label: 'PNG', value: 'image/png' },
  { label: 'GIF', value: 'image/gif' },
  { label: 'WebP', value: 'image/webp' },
  { label: 'SVG', value: 'image/svg+xml' },
  { label: 'BMP', value: 'image/bmp' },
  { label: 'TIFF', value: 'image/tiff' }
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
      defaultImageUrl: 'https://www.bing.com/th?id=OHR.ZafraCastle_ROW1465653487_1920x1080.jpg',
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
    <div class="page-header">
      <h2 class="page-title">
        <el-icon><Setting /></el-icon>
        上传配置管理
      </h2>
      <div class="header-actions">
        <el-button :icon="Refresh" @click="handleRefresh" :loading="loading">
          刷新
        </el-button>
        <el-button @click="handleReset" :loading="saving">
          重置默认
        </el-button>
        <el-button type="primary" :icon="Setting" :loading="saving" @click="handleSave">
          保存配置
        </el-button>
      </div>
    </div>

    <!-- 配置表单 -->
    <el-card v-loading="loading" class="config-card">
      <el-alert
        title="上传配置说明"
        type="info"
        :closable="false"
        show-icon
        class="config-alert"
      >
        <p>这些配置将影响图片上传的行为和限制。修改后即时生效。</p>
      </el-alert>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="config-form"
      >
        <!-- 允许的图片类型 -->
        <el-form-item label="允许的图片类型">
          <el-checkbox-group v-model="form.allowedTypes">
            <el-checkbox
              v-for="option in imageTypeOptions"
              :key="option.value"
              :label="option.value"
            >
              {{ option.label }}
            </el-checkbox>
          </el-checkbox-group>
          <div class="form-tip">
            <el-icon><InfoFilled /></el-icon>
            <span>选中允许上传的图片格式，未选中的类型将被拒绝上传</span>
          </div>
        </el-form-item>

        <!-- 最大文件大小 -->
        <el-form-item label="最大文件大小 (MB)" prop="maxFileSizeMB">
          <el-slider
            v-model="form.maxFileSizeMB"
            :min="1"
            :max="100"
            :step="1"
            show-input
          />
          <div class="form-tip">
            <el-icon><InfoFilled /></el-icon>
            <span>单个文件的最大允许大小，范围 1-100 MB</span>
          </div>
        </el-form-item>

        <!-- 默认图片 URL -->
        <el-form-item label="默认图片 URL" prop="defaultImageUrl">
          <el-input
            v-model="form.defaultImageUrl"
            placeholder="https://example.com/default-image.jpg"
            clearable
          />
          <div class="form-tip">
            <el-icon><InfoFilled /></el-icon>
            <span>当文章没有封面图时显示的默认图片，需要是有效的 HTTP/HTTPS URL</span>
          </div>
        </el-form-item>

        <!-- 图片基础 URL -->
        <el-form-item label="图片基础 URL" prop="imageBaseUrl">
          <el-input
            v-model="form.imageBaseUrl"
            placeholder="/uploads/images"
            clearable
          />
          <div class="form-tip">
            <el-icon><InfoFilled /></el-icon>
            <span>上传图片的访问路径前缀，通常不需要修改</span>
          </div>
        </el-form-item>

        <!-- 本地存储开关 -->
        <el-form-item label="本地存储">
          <el-switch
            v-model="form.enableLocalStorage"
            active-text="开启"
            inactive-text="关闭"
          />
          <div class="form-tip">
            <el-icon><InfoFilled /></el-icon>
            <span>关闭后将禁用本地图片上传功能（仅影响新上传，已有图片仍可访问）</span>
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 当前配置预览 -->
    <el-card class="preview-card">
      <template #header>
        <span>当前配置预览</span>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="允许类型">
          {{ form.allowedTypes.map(t => t.replace('image/', '').toUpperCase()).join(', ') }}
        </el-descriptions-item>
        <el-descriptions-item label="最大文件大小">
          {{ form.maxFileSizeMB }} MB
        </el-descriptions-item>
        <el-descriptions-item label="默认图片" :span="2">
          <el-image
            :src="form.defaultImageUrl"
            style="width: 200px; height: 120px; border-radius: 4px"
            fit="cover"
          >
            <template #error>
              <div class="image-error">
                <el-icon><InfoFilled /></el-icon>
                <span>图片加载失败</span>
              </div>
            </template>
          </el-image>
        </el-descriptions-item>
        <el-descriptions-item label="图片基础 URL">
          {{ form.imageBaseUrl }}
        </el-descriptions-item>
        <el-descriptions-item label="本地存储">
          <el-tag :type="form.enableLocalStorage ? 'success' : 'danger'">
            {{ form.enableLocalStorage ? '开启' : '关闭' }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<style scoped>
.upload-config {
  padding: var(--space-lg);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);
}

.page-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin: 0;
  font-size: 1.5rem;
  color: var(--text-primary);
}

.header-actions {
  display: flex;
  gap: var(--space-sm);
}

.config-card {
  margin-bottom: var(--space-lg);
}

.config-alert {
  margin-bottom: var(--space-lg);
}

.config-form {
  max-width: 800px;
}

.form-tip {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin-top: var(--space-xs);
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.preview-card {
  margin-top: var(--space-lg);
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  gap: var(--space-xs);
}

:deep(.el-checkbox-group) {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

:deep(.el-slider) {
  width: 100%;
}
</style>
