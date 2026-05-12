<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Sunny,
  Moon,
  Picture,
  Brush,
  Setting,
  ArrowLeft,
  InfoFilled,
  RefreshRight,
  Check,
} from '@element-plus/icons-vue'
import { useTheme } from '@/composables/useTheme'
import { useBackground } from '@/composables/useBackground'
import {
  useTransparency,
  type TransparencyType,
  getAllTransparencyStrategies,
} from '@/composables/useTransparency'

/**
 * 页面设置面板组件
 * 整合主题、背景、透明度和模糊度设置
 */

const { theme: currentTheme, isDark, setTheme } = useTheme()
const { config: backgroundConfig, options: backgroundOptions, toggleBackground, setBackgroundImage, setDefaultBackground, fetchBingImageUrl } = useBackground()
const {
  config: transparencyConfig,
  setTransparencyLevel,
  toggleTransparency,
  resetTransparency,
  getCurrentOpacity,
} = useTransparency()

// 面板显示状态
const visible = ref(false)

// 当前视图：'main' | 'background-list'
const currentView = ref<'main' | 'background-list'>('main')

// 本地状态（用于滑块实时预览）
const localLevel = ref(transparencyConfig.value.level)
const localBlur = ref(0)

// 默认背景预览 URL
const defaultBackgroundPreviewUrl = ref('')

// 备用默认背景图片（当 API 失败时使用）
const FALLBACK_BING_IMAGE = 'https://cn.bing.com/th?id=OHR.QueenslandReef_ZH-CN1138150002_UHD.jpg'

// 加载默认背景预览
async function loadDefaultBackgroundPreview() {
  try {
    const url = await fetchBingImageUrl(true)
    defaultBackgroundPreviewUrl.value = url
  } catch (error) {
    console.error('加载默认背景预览失败，使用备用图片:', error)
    // 使用备用图片
    defaultBackgroundPreviewUrl.value = FALLBACK_BING_IMAGE
  }
}

// 检查当前是否使用的是默认背景
const isDefaultBackgroundActive = computed(() => {
  // 如果 localStorage 中保存的是默认背景标记，则认为激活
  const savedValue = localStorage.getItem('reticulum-user-background')
  return savedValue === '__DEFAULT__'
})

// 选择默认背景（使用 useBackground 中的方法）
async function selectDefaultBackground() {
  await setDefaultBackground()
  // 刷新预览图
  await loadDefaultBackgroundPreview()
}

// 从 CSS 变量读取当前模糊度
function getCurrentBlur(): number {
  if (typeof document === 'undefined') return 0
  const root = getComputedStyle(document.documentElement)
  const blur = root.getPropertyValue('--bg-blur-amount').trim()
  return parseInt(blur) || 0
}

// 初始化本地状态
watch(
  () => visible.value,
  async (isVisible) => {
    if (isVisible) {
      localLevel.value = transparencyConfig.value.level
      localBlur.value = getCurrentBlur()
      // 加载默认背景预览
      await loadDefaultBackgroundPreview()
    }
  }
)

// 主题选项
const themeOptions = [
  { value: 'light' as const, label: '浅色', icon: Sunny },
  { value: 'dark' as const, label: '深色', icon: Moon },
  { value: 'auto' as const, label: '自动', icon: Setting },
]

// 透明度策略信息
const transparencyStrategies = computed(() => {
  const strategies = getAllTransparencyStrategies()
  const types: TransparencyType[] = ['article', 'modal', 'navbar', 'card', 'normal']

  return types.map((type) => ({
    type,
    strategy: strategies[type],
    currentOpacity: getCurrentOpacity(type, isDark.value),
  }))
})

// 计算属性：是否启用背景
const isBackgroundEnabled = computed({
  get: () => backgroundConfig.value.enabled,
  set: () => toggleBackground(),
})

// 计算属性：透明度启用状态
const isTransparencyEnabled = computed({
  get: () => transparencyConfig.value.enabled,
  set: () => {
    toggleTransparency(isDark.value)
    localLevel.value = transparencyConfig.value.level
  },
})

/**
 * 打开面板
 */
function open() {
  visible.value = true
  currentView.value = 'main'
}

/**
 * 关闭面板
 */
function close() {
  visible.value = false
  currentView.value = 'main'
}

/**
 * 切换面板显示状态
 */
function toggle() {
  visible.value = !visible.value
  if (!visible.value) {
    currentView.value = 'main'
  }
}

/**
 * 切换到背景列表视图
 */
function showBackgroundList() {
  currentView.value = 'background-list'
}

/**
 * 返回主视图
 */
function backToMain() {
  currentView.value = 'main'
}

/**
 * 选择背景图片
 * @param url - 图片URL
 */
function selectBackground(url: string) {
  setBackgroundImage(url)
}

/**
 * 处理主题切换
 */
function handleThemeChange(newTheme: 'light' | 'dark' | 'auto') {
  setTheme(newTheme)
}

/**
 * 处理透明度滑块变化（实时预览）
 * @param value - 滑块值，可能是 number 或 number[]（范围模式）
 */
function handleLevelChange(value: number | number[]) {
  const numValue = Array.isArray(value) ? (value[0] ?? 100) : value
  localLevel.value = numValue
  setTransparencyLevel(numValue, isDark.value)
}

/**
 * 处理模糊度滑块变化（实时预览）
 * @param value - 滑块值，可能是 number 或 number[]（范围模式）
 */
function handleBlurChange(value: number | number[]) {
  const numValue = Array.isArray(value) ? (value[0] ?? 0) : value
  localBlur.value = numValue
  const root = document.documentElement
  root.style.setProperty('--bg-blur-amount', `${numValue}px`)
  // 保存到 localStorage
  localStorage.setItem('reticulum-bg-blur', String(numValue))
}

/**
 * 重置所有设置
 */
function handleReset() {
  // 重置透明度
  resetTransparency(isDark.value)
  localLevel.value = 100

  // 重置模糊度
  localBlur.value = 0
  const root = document.documentElement
  root.style.setProperty('--bg-blur-amount', '0px')
  localStorage.removeItem('reticulum-bg-blur')
}

/**
 * 格式化百分比显示
 */
function formatPercent(value: number): string {
  return `${value}%`
}

/**
 * 格式化像素显示
 */
function formatPx(value: number): string {
  return `${value}px`
}

// 暴露方法给父组件
defineExpose({
  open,
  close,
  toggle,
  visible,
})
</script>

<template>
  <div class="page-settings-panel">
    <!-- 触发按钮 -->
    <slot name="trigger" :toggle="toggle" :open="open">
      <button
        class="settings-trigger"
        :class="{ active: visible }"
        title="页面设置"
        @click="toggle"
      >
        <el-icon :size="20">
          <Brush />
        </el-icon>
      </button>
    </slot>

    <!-- 设置面板抽屉 -->
    <el-drawer
      v-model="visible"
      :title="currentView === 'main' ? '页面设置' : '选择背景图片'"
      :size="360"
      :with-header="true"
      direction="rtl"
      class="settings-drawer"
      :z-index="3000"
      modal-class="settings-drawer-modal"
      append-to-body
    >
      <!-- 主设置视图 -->
      <div v-if="currentView === 'main'" class="settings-content">
        <!-- 主题设置区域 -->
        <section class="setting-section">
          <h3 class="section-title">
            <el-icon><Sunny /></el-icon>
            主题配色
          </h3>
          <div class="theme-options">
            <button
              v-for="option in themeOptions"
              :key="option.value"
              class="theme-option"
              :class="{ active: currentTheme === option.value }"
              @click="handleThemeChange(option.value)"
            >
              <el-icon :size="18">
                <component :is="option.icon" />
              </el-icon>
              <span>{{ option.label }}</span>
            </button>
          </div>
        </section>

        <!-- 背景设置区域 -->
        <section class="setting-section">
          <h3 class="section-title">
            <el-icon><Picture /></el-icon>
            背景设置
          </h3>

          <!-- 背景开关 -->
          <div class="setting-row">
            <div class="setting-label">
              <span>背景图片</span>
              <span class="setting-desc">启用自定义背景</span>
            </div>
            <el-switch v-model="isBackgroundEnabled" />
          </div>

          <!-- 背景图片选择入口 -->
          <div
            class="setting-row setting-link"
            @click="showBackgroundList"
          >
            <div class="setting-label">
              <span>选择背景</span>
              <span class="setting-desc">
                {{ backgroundOptions.length > 0 ? `${backgroundOptions.length} 张可用图片` : '使用默认图片' }}
              </span>
            </div>
            <el-icon><ArrowLeft class="rotate-180" /></el-icon>
          </div>

          <!-- 背景模糊度 -->
          <div class="setting-row">
            <div class="setting-label">
              <span>背景模糊</span>
              <span class="setting-desc">调整背景模糊程度</span>
            </div>
            <span class="setting-value">{{ formatPx(localBlur) }}</span>
          </div>
          <div class="slider-row">
            <el-slider
              v-model="localBlur"
              :min="0"
              :max="20"
              :step="1"
              show-stops
              @input="handleBlurChange"
            />
          </div>
        </section>

        <!-- 透明度设置区域 -->
        <section class="setting-section">
          <h3 class="section-title">
            <el-icon><Brush /></el-icon>
            透明度
            <el-tooltip
              content="智能透明度系统会自动保护文章和弹窗的可读性"
              placement="top"
            >
              <el-icon class="info-icon"><InfoFilled /></el-icon>
            </el-tooltip>
          </h3>

          <!-- 透明度开关 -->
          <div class="setting-row">
            <div class="setting-label">
              <span>启用透明度</span>
              <span class="setting-desc">调整界面元素透明度</span>
            </div>
            <el-switch v-model="isTransparencyEnabled" />
          </div>

          <!-- 透明度滑块 -->
          <div v-if="transparencyConfig.enabled" class="transparency-controls">
            <div class="setting-row">
              <div class="setting-label">
                <span>全局透明度</span>
                <span class="setting-desc">基础不透明度</span>
              </div>
              <span class="setting-value">{{ formatPercent(localLevel) }}</span>
            </div>
            <div class="slider-row">
              <el-slider
                v-model="localLevel"
                :min="0"
                :max="100"
                :step="5"
                @input="handleLevelChange"
              />
            </div>

            <!-- 智能保护提示 -->
            <div class="protection-notice">
              <el-icon><InfoFilled /></el-icon>
              <span>智能保护已启用，以下区域有最低不透明度限制：</span>
            </div>

            <!-- 各类型当前不透明度展示 -->
            <div class="opacity-preview">
              <div
                v-for="item in transparencyStrategies"
                :key="item.type"
                class="opacity-item"
              >
                <span class="opacity-name">{{ item.strategy.description.split('：')[0] }}</span>
                <div class="opacity-bar">
                  <div
                    class="opacity-fill"
                    :style="{ width: `${item.currentOpacity * 100}%` }"
                  />
                </div>
                <span class="opacity-value">{{ Math.round(item.currentOpacity * 100) }}%</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 重置按钮 -->
        <section class="setting-section reset-section">
          <el-button type="info" plain @click="handleReset">
            <el-icon><RefreshRight /></el-icon>
            重置所有设置
          </el-button>
        </section>
      </div>

      <!-- 背景图片列表视图 -->
      <div v-else-if="currentView === 'background-list'" class="settings-content background-list-view">
        <!-- 返回按钮 -->
        <div class="back-button" @click="backToMain">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回设置</span>
        </div>

        <!-- 默认背景选项 -->
        <div class="default-background-section">
          <h4 class="section-subtitle">默认背景</h4>
          <div
            class="background-item default-item"
            :class="{ active: isDefaultBackgroundActive }"
            @click="selectDefaultBackground()"
          >
            <img
              v-if="defaultBackgroundPreviewUrl"
              :src="defaultBackgroundPreviewUrl"
              alt="默认背景"
              class="background-thumb"
              loading="lazy"
            />
            <div v-else class="background-thumb loading-thumb">
              <el-icon><Picture /></el-icon>
            </div>
            <div class="background-name">默认背景 (随机)</div>
            <div v-if="isDefaultBackgroundActive" class="selected-indicator">
              <el-icon><Check /></el-icon>
            </div>
          </div>
        </div>

        <!-- 管理员配置的图片列表 -->
        <div v-if="backgroundOptions.length > 0" class="custom-background-section">
          <h4 class="section-subtitle">自定义背景</h4>
          <div class="background-grid">
            <div
              v-for="option in backgroundOptions"
              :key="option.id"
              class="background-item"
              :class="{ active: backgroundConfig.url === option.url }"
              @click="selectBackground(option.url)"
            >
              <img
                :src="option.thumbnail || option.url"
                :alt="option.name"
                class="background-thumb"
                loading="lazy"
              />
              <div class="background-name">{{ option.name }}</div>
              <div v-if="backgroundConfig.url === option.url" class="selected-indicator">
                <el-icon><Check /></el-icon>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.page-settings-panel {
  display: inline-flex;
}

/* 触发按钮样式 */
.settings-trigger {
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition: all var(--transition-fast);
}

.settings-trigger:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.settings-trigger.active {
  background: var(--primary-light);
  color: var(--primary-color);
}

/* 抽屉遮罩层样式 - 使用更高优先级选择器 */
:global(.el-overlay.settings-drawer-modal) {
  z-index: 2999 !important;
}

/* 设置抽屉样式 - 针对 Element Plus 的 drawer 结构 */
:global(.el-drawer__wrapper.settings-drawer) {
  z-index: 3000 !important;
}

:global(.el-drawer__wrapper.settings-drawer .el-drawer) {
  z-index: 3000 !important;
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-modal, 1)) !important;
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

/* 设置内容区域 */
.settings-content {
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

/* 设置区域 */
.setting-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.section-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  padding-bottom: var(--space-sm);
  border-bottom: 1px solid var(--border-color);
}

.section-title .el-icon {
  color: var(--primary-color);
}

.info-icon {
  margin-left: auto;
  color: var(--text-muted) !important;
  cursor: help;
}

/* 主题选项 */
.theme-options {
  display: flex;
  gap: var(--space-sm);
}

.theme-option {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.theme-option:hover {
  border-color: var(--primary-hover);
}

.theme-option.active {
  border-color: var(--primary-color);
  background: var(--primary-light);
  color: var(--primary-color);
}

.theme-option span {
  font-size: 0.875rem;
  font-weight: 500;
}

/* 设置行 */
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) 0;
}

.setting-row.setting-link {
  cursor: pointer;
  padding: var(--space-sm);
  margin: 0 calc(-1 * var(--space-sm));
  border-radius: var(--radius-sm);
  transition: background var(--transition-fast);
}

.setting-row.setting-link:hover {
  background: var(--bg-secondary);
}

.setting-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.setting-label span:first-child {
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--text-primary);
}

.setting-desc {
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.setting-value {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--primary-color);
  font-variant-numeric: tabular-nums;
}

/* 滑块行 */
.slider-row {
  padding: 0 var(--space-xs);
}

.slider-row :deep(.el-slider__runway) {
  margin: 8px 0;
}

/* 透明度控制区域 */
.transparency-controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-md);
  background: var(--bg-secondary);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-color);
}

/* 保护提示 */
.protection-notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-sm);
  background: var(--primary-light);
  border-radius: var(--radius-sm);
  font-size: 0.8125rem;
  color: var(--primary-color);
}

.protection-notice .el-icon {
  flex-shrink: 0;
  margin-top: 1px;
}

/* 不透明度预览 */
.opacity-preview {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.opacity-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.opacity-name {
  width: 80px;
  font-size: 0.8125rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.opacity-bar {
  flex: 1;
  height: 6px;
  background: var(--bg-tertiary);
  border-radius: 3px;
  overflow: hidden;
}

.opacity-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-hover));
  border-radius: 3px;
  transition: width 0.3s ease;
}

.opacity-value {
  width: 40px;
  text-align: right;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

/* 重置区域 */
.reset-section {
  padding-top: var(--space-md);
  border-top: 1px solid var(--border-color);
}

.reset-section .el-button {
  width: 100%;
}

/* 旋转箭头 */
.rotate-180 {
  transform: rotate(180deg);
}

/* 背景列表视图 */
.background-list-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

/* 返回按钮 */
.back-button {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm);
  margin: calc(-1 * var(--space-md)) calc(-1 * var(--space-md)) 0;
  padding: var(--space-md);
  border-bottom: 1px solid var(--border-color);
  cursor: pointer;
  color: var(--text-secondary);
  transition: all var(--transition-fast);
}

.back-button:hover {
  color: var(--text-primary);
  background: var(--bg-secondary);
}

.back-button span {
  font-size: 0.9375rem;
  font-weight: 500;
}

/* 背景图片网格 */
.background-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-md);
  padding: var(--space-sm) 0;
}

/* 背景图片项 */
.background-item {
  position: relative;
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all var(--transition-fast);
  aspect-ratio: 16 / 10;
}

.background-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.background-item.active {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.background-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.background-name {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: var(--space-sm);
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
  color: white;
  font-size: 0.8125rem;
  font-weight: 500;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 选中指示器 */
.selected-indicator {
  position: absolute;
  top: var(--space-xs);
  right: var(--space-xs);
  width: 24px;
  height: 24px;
  background: var(--primary-color);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.875rem;
}

/* 默认背景和自定义背景区域 */
.default-background-section,
.custom-background-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.section-subtitle {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0;
  padding: var(--space-xs) 0;
}

/* 默认背景项样式 */
.default-item {
  aspect-ratio: 16 / 9;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-xl) var(--space-md);
  gap: var(--space-md);
  color: var(--text-muted);
  text-align: center;
}

.empty-state p {
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.empty-desc {
  font-size: 0.875rem;
}
</style>
