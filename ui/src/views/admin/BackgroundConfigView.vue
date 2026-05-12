<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Picture, Check, View, Hide, Link, Loading } from '@element-plus/icons-vue'
import { getAdminBackgroundConfig, updateBackgroundConfig, type BackgroundConfig } from '@/api/config'

/**
 * 背景配置管理页面
 * 管理员可在此配置全局背景图片
 */

// 加载状态
const loading = ref(false)
const saving = ref(false)

// 表单数据
const form = reactive<BackgroundConfig>({
  url: '',
  enabled: false
})

// 原始数据（用于重置）
const originalForm = ref<BackgroundConfig | null>(null)

// 预览状态
const previewEnabled = ref(false)

// 表单引用
const formRef = ref()

// 表单验证规则
const rules = {
  url: [
    { required: true, message: '请输入背景图片 URL', trigger: 'blur' },
    { type: 'url', message: '请输入有效的 URL', trigger: 'blur' }
  ]
}

/**
 * 加载背景配置
 */
async function loadConfig() {
  loading.value = true
  try {
    const res = await getAdminBackgroundConfig()
    if (res.success && res.data) {
      Object.assign(form, res.data)
      originalForm.value = JSON.parse(JSON.stringify(res.data))
      previewEnabled.value = form.enabled
    } else {
      ElMessage.error('获取配置失败')
    }
  } catch (error) {
    ElMessage.error('获取配置失败')
    console.error('Load background config error:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 保存背景配置
 */
async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const res = await updateBackgroundConfig({
      url: form.url,
      enabled: form.enabled
    })

    if (res.success) {
      ElMessage.success('配置已保存')
      originalForm.value = JSON.parse(JSON.stringify(form))
      previewEnabled.value = form.enabled
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (error) {
    ElMessage.error('保存失败')
    console.error('Save background config error:', error)
  } finally {
    saving.value = false
  }
}

/**
 * 重置配置
 */
async function handleReset() {
  try {
    await ElMessageBox.confirm(
      '确定要重置为默认配置吗？这将清空背景图片设置并禁用背景。',
      '确认重置',
      {
        type: 'warning',
        confirmButtonText: '重置',
        cancelButtonText: '取消'
      }
    )

    const defaultConfig: Partial<BackgroundConfig> = {
      url: '',
      enabled: false
    }

    saving.value = true
    const res = await updateBackgroundConfig(defaultConfig)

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

/**
 * 刷新配置
 */
async function handleRefresh() {
  await loadConfig()
  ElMessage.success('配置已刷新')
}

/**
 * 切换背景启用状态
 */
function toggleEnabled() {
  form.enabled = !form.enabled
}

/**
 * 获取预览样式
 */
function getPreviewStyle() {
  if (!form.url || !previewEnabled.value) {
    return {}
  }
  return {
    backgroundImage: `url(${form.url})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }
}

onMounted(() => {
  loadConfig()
})
</script>

<template>
  <div class="background-config">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">背景配置</h1>
        <p class="page-subtitle">管理网站全局背景图片</p>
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
          <!-- 背景启用状态 -->
          <div class="form-section">
            <h3 class="section-title">
              <el-icon><View /></el-icon>
              背景启用状态
            </h3>
            <p class="section-desc">控制是否在前台显示背景图片</p>
            <div class="toggle-wrapper">
              <button
                type="button"
                class="toggle-btn"
                :class="{ active: form.enabled }"
                @click="toggleEnabled"
              >
                <el-icon v-if="form.enabled"><View /></el-icon>
                <el-icon v-else><Hide /></el-icon>
                <span>{{ form.enabled ? '已启用' : '已禁用' }}</span>
              </button>
              <span class="toggle-hint">
                {{ form.enabled ? '前台将显示背景图片' : '前台不显示背景图片' }}
              </span>
            </div>
          </div>

          <!-- 背景图片 URL -->
          <div class="form-section">
            <h3 class="section-title">
              <el-icon><Link /></el-icon>
              背景图片地址
            </h3>
            <p class="section-desc">输入背景图片的完整 URL 地址</p>
            <el-form-item prop="url" class="url-input-item">
              <el-input
                v-model="form.url"
                placeholder="https://example.com/background.jpg"
                size="large"
                clearable
              >
                <template #prefix>
                  <el-icon><Picture /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            <div class="url-hint">
              <p>提示：建议使用 HTTPS 协议的图片地址</p>
              <p>推荐尺寸：1920x1080 或更大，以获得最佳显示效果</p>
            </div>
          </div>
        </el-form>
      </div>

      <!-- 预览区域 -->
      <div class="config-preview">
        <div class="preview-card">
          <h3 class="preview-title">
            <el-icon><View /></el-icon>
            效果预览
          </h3>
          <div class="preview-wrapper">
            <div
              class="preview-image"
              :style="getPreviewStyle()"
            >
              <div v-if="!form.url || !previewEnabled" class="preview-placeholder">
                <el-icon :size="48"><Picture /></el-icon>
                <p>{{ !form.url ? '请输入背景图片 URL' : '背景已禁用' }}</p>
              </div>
            </div>
          </div>
          <div class="preview-info">
            <p class="preview-status">
              状态：<span :class="{ 'status-enabled': form.enabled, 'status-disabled': !form.enabled }">
                {{ form.enabled ? '已启用' : '已禁用' }}
              </span>
            </p>
            <p v-if="form.url" class="preview-url" :title="form.url">
              URL：{{ form.url.length > 40 ? form.url.slice(0, 40) + '...' : form.url }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.background-config {
  padding: var(--space-lg);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--space-xl);
  padding-bottom: var(--space-lg);
  border-bottom: 1px solid var(--border-color);
}

.page-title {
  font-size: var(--font-size-2xl);
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--space-xs);
}

.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: var(--space-sm);
}

.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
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
  opacity: 0.6;
  cursor: not-allowed;
}

.config-grid {
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: var(--space-xl);
}

@media (max-width: 1024px) {
  .config-grid {
    grid-template-columns: 1fr;
  }
}

.config-main {
  min-width: 0;
}

.config-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.form-section {
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  border: 1px solid var(--border-color);
}

.section-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--space-sm);
}

.section-desc {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin: 0 0 var(--space-md);
}

.toggle-wrapper {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-lg);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 2px solid var(--border-color);
  background: var(--bg-primary);
  color: var(--text-secondary);
}

.toggle-btn.active {
  border-color: var(--primary-color);
  background: var(--primary-color);
  color: white;
}

.toggle-btn:hover {
  border-color: var(--primary-color);
}

.toggle-hint {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.url-input-item {
  margin-bottom: var(--space-sm);
}

.url-hint {
  font-size: var(--font-size-xs);
  color: var(--text-tertiary);
  line-height: 1.6;
}

.url-hint p {
  margin: 0;
}

.config-preview {
  position: sticky;
  top: var(--space-lg);
}

.preview-card {
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  border: 1px solid var(--border-color);
}

.preview-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--space-md);
}

.preview-wrapper {
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--bg-tertiary);
  aspect-ratio: 16 / 10;
}

.preview-image {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  color: var(--text-tertiary);
}

.preview-placeholder p {
  margin: 0;
  font-size: var(--font-size-sm);
}

.preview-info {
  margin-top: var(--space-md);
  padding-top: var(--space-md);
  border-top: 1px solid var(--border-color);
}

.preview-info p {
  margin: var(--space-xs) 0;
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.preview-status .status-enabled {
  color: var(--success-color);
  font-weight: 500;
}

.preview-status .status-disabled {
  color: var(--text-tertiary);
}

.preview-url {
  word-break: break-all;
}

@media (max-width: 768px) {
  .background-config {
    padding: var(--space-md);
  }

  .page-header {
    flex-direction: column;
    gap: var(--space-md);
  }

  .header-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .toggle-wrapper {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
