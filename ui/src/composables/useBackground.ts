import { ref, onMounted } from 'vue'
import { getBackgroundConfig, getBackgroundImageOptions, type BackgroundImageOption } from '@/api/config'

/**
 * 背景配置接口
 */
export interface BackgroundConfig {
  url: string
  enabled: boolean
}

// 全局状态，确保只加载一次
let globalConfig: BackgroundConfig | null = null
let globalOptions: BackgroundImageOption[] = []
let isLoading = false
let loadPromise: Promise<void> | null = null

/**
 * 背景管理组合式函数
 * 负责从后端获取背景配置并应用到页面
 * @returns 背景相关状态和方法
 */
export function useBackground() {
  const config = ref<BackgroundConfig>(globalConfig || { url: '', enabled: false })
  const options = ref<BackgroundImageOption[]>(globalOptions)
  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * 应用背景配置到 DOM
   * @param bgConfig - 背景配置对象
   */
  function applyBackground(bgConfig: BackgroundConfig) {
    const root = document.documentElement

    if (bgConfig.enabled && bgConfig.url) {
      // 设置背景图片
      root.style.setProperty('--bg-image-url', `url(${bgConfig.url})`)
      root.style.setProperty('--bg-image-enabled', '1')
    } else {
      // 禁用背景图片
      root.style.setProperty('--bg-image-url', '')
      root.style.setProperty('--bg-image-enabled', '0')
    }
  }

  /**
   * 从后端获取背景配置
   */
  async function fetchBackgroundConfig() {
    // 如果已经有全局配置，直接使用
    if (globalConfig) {
      config.value = globalConfig
      applyBackground(config.value)
      return
    }

    // 如果正在加载中，等待加载完成
    if (isLoading && loadPromise) {
      await loadPromise
      if (globalConfig) {
        config.value = globalConfig
        applyBackground(config.value)
      }
      return
    }

    loading.value = true
    error.value = null
    isLoading = true

    loadPromise = (async () => {
      try {
        const [configResponse, optionsResponse] = await Promise.all([
          getBackgroundConfig(),
          getBackgroundImageOptions()
        ])
        if (configResponse.success && configResponse.data) {
          globalConfig = configResponse.data
          config.value = globalConfig
          applyBackground(config.value)
        }
        if (optionsResponse.success && optionsResponse.data) {
          globalOptions = optionsResponse.data
          options.value = globalOptions
        }
      } catch (err) {
        error.value = err instanceof Error ? err.message : '获取背景配置失败'
        console.error('Failed to fetch background config:', err)
      } finally {
        loading.value = false
        isLoading = false
      }
    })()

    await loadPromise
  }

  /**
   * 设置背景图片（用户选择）
   * @param imageUrl - 图片URL
   */
  function setBackgroundImage(imageUrl: string) {
    config.value.url = imageUrl
    config.value.enabled = true
    applyBackground(config.value)
    // 保存用户选择到 localStorage
    localStorage.setItem('reticulum-user-background', imageUrl)
  }

  /**
   * 加载用户保存的背景选择
   */
  function loadUserBackgroundPreference() {
    const savedUrl = localStorage.getItem('reticulum-user-background')
    if (savedUrl && config.value.enabled) {
      config.value.url = savedUrl
      applyBackground(config.value)
    }
  }

  /**
   * 初始化背景
   */
  function initBackground() {
    fetchBackgroundConfig().then(() => {
      loadUserBackgroundPreference()
    })
  }

  onMounted(() => {
    initBackground()
  })

  /**
   * 切换背景启用状态（仅本地，不保存到后端）
   */
  function toggleBackground() {
    const newEnabled = !config.value.enabled
    config.value.enabled = newEnabled
    applyBackground(config.value)
  }

  return {
    config,
    options,
    loading,
    error,
    applyBackground,
    fetchBackgroundConfig,
    initBackground,
    toggleBackground,
    setBackgroundImage,
    loadUserBackgroundPreference,
  }
}
