import { ref, onMounted } from 'vue'
import { getBackgroundConfig, getBackgroundImageOptions, getBingImageUrl, type BackgroundImageOption } from '@/api/config'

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

// localStorage 中标记使用默认背景的特殊值
const USE_DEFAULT_BACKGROUND_MARKER = '__DEFAULT__'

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
   * 从后端获取 Bing 图片的真实 URL
   * @param random - 是否随机获取
   * @returns Bing 图片的真实 URL
   * @throws 获取失败时抛出错误
   */
  async function fetchBingImageUrl(random: boolean = true): Promise<string> {
    const res = await getBingImageUrl(random)
    if (!res.success || !res.data?.url) {
      throw new Error(res.error || '获取 Bing 图片失败')
    }
    return res.data.url
  }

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

  // 备用默认背景图片（当 API 失败时使用）
  const FALLBACK_BING_IMAGE = 'https://cn.bing.com/th?id=OHR.QueenslandReef_ZH-CN1138150002_UHD.jpg'

  /**
   * 设置使用默认背景（随机 Bing 图片）
   */
  async function setDefaultBackground() {
    try {
      const imageUrl = await fetchBingImageUrl(true)
      config.value.url = imageUrl
    } catch (error) {
      console.error('获取 Bing 图片失败，使用备用图片:', error)
      config.value.url = FALLBACK_BING_IMAGE
    }
    config.value.enabled = true
    applyBackground(config.value)
    // 保存特殊标记到 localStorage，表示使用默认背景
    localStorage.setItem('reticulum-user-background', USE_DEFAULT_BACKGROUND_MARKER)
  }

  /**
   * 加载用户保存的背景选择
   */
  async function loadUserBackgroundPreference() {
    const savedValue = localStorage.getItem('reticulum-user-background')
    if (!savedValue || !config.value.enabled) return

    // 如果保存的是默认背景标记，获取新的随机图片
    if (savedValue === USE_DEFAULT_BACKGROUND_MARKER) {
      try {
        const imageUrl = await fetchBingImageUrl(true)
        config.value.url = imageUrl
      } catch (error) {
        console.error('加载用户偏好背景失败，使用备用图片:', error)
        config.value.url = FALLBACK_BING_IMAGE
      }
      applyBackground(config.value)
    } else {
      // 使用保存的自定义背景 URL
      config.value.url = savedValue
      applyBackground(config.value)
    }
  }

  /**
   * 初始化背景
   */
  async function initBackground() {
    // 获取背景配置
    await fetchBackgroundConfig()
    // 加载用户偏好
    await loadUserBackgroundPreference()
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
    setDefaultBackground,
    loadUserBackgroundPreference,
    fetchBingImageUrl,
  }
}
