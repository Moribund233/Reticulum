import { ref, onMounted } from 'vue'

const STORAGE_KEY = 'reticulum-transparency'

/**
 * 透明度配置接口
 */
export interface TransparencyConfig {
  /** 是否启用透明度调节 */
  enabled: boolean
  /** 透明度级别 (0-100)，100表示完全不透明 */
  level: number
}

/**
 * 透明度策略类型
 */
export type TransparencyType = 'normal' | 'card' | 'article' | 'modal' | 'navbar'

/**
 * 透明度策略配置
 * 定义不同组件类型的透明度计算策略
 */
interface TransparencyStrategy {
  /** 倍率: 用户设置的实际影响比例 (0-1) */
  multiplier: number
  /** 最低不透明度阈值 (0-1)，不允许低于此值 */
  minOpacity: number
  /** 描述信息 */
  description: string
}

/**
 * 透明度策略映射表
 * 针对不同组件类型应用不同的透明度策略
 */
const TRANSPARENCY_STRATEGY: Record<TransparencyType, TransparencyStrategy> = {
  normal: {
    multiplier: 1,
    minOpacity: 0.3,
    description: '普通组件: 完全跟随用户设置',
  },
  card: {
    multiplier: 0.8,
    minOpacity: 0.4,
    description: '卡片组件: 80%用户设置影响',
  },
  article: {
    multiplier: 0.5,
    minOpacity: 0.75,
    description: '文章区域: 阅读优先，保守调整',
  },
  modal: {
    multiplier: 0.2,
    minOpacity: 0.9,
    description: '弹窗/模态框: 几乎不透明',
  },
  navbar: {
    multiplier: 0.7,
    minOpacity: 0.5,
    description: '导航栏: 适中透明',
  },
}

/**
 * 暗色主题下的透明度策略调整
 * 暗色主题通常需要更高的最低不透明度以保证可读性
 */
const DARK_THEME_ADJUSTMENTS: Partial<Record<TransparencyType, Partial<TransparencyStrategy>>> = {
  article: {
    multiplier: 0.4,
    minOpacity: 0.85,
  },
  modal: {
    minOpacity: 0.95,
  },
}

/**
 * 计算实际不透明度
 *
 * @param userLevel - 用户设置的透明度级别 (0-100)
 * @param type - 组件类型
 * @param isDark - 是否为暗色主题
 * @returns 实际不透明度 (0-1)
 */
export function calculateOpacity(
  userLevel: number,
  type: TransparencyType,
  isDark: boolean = false
): number {
  let strategy = TRANSPARENCY_STRATEGY[type]

  // 暗色主题应用调整
  if (isDark && DARK_THEME_ADJUSTMENTS[type]) {
    strategy = {
      ...strategy,
      ...DARK_THEME_ADJUSTMENTS[type],
    }
  }

  // 用户设置转为 0-1 比例
  const userRatio = userLevel / 100

  // 计算透明度: 1 - (用户设置 * 倍率)
  // 用户设置 100(完全不透明) -> 透明度 0
  // 用户设置 0(完全透明) -> 透明度 1 * 倍率
  const transparency = userRatio * strategy.multiplier
  let opacity = 1 - transparency

  // 应用最低阈值
  opacity = Math.max(opacity, strategy.minOpacity)

  // 保留两位小数
  return Math.round(opacity * 100) / 100
}

/**
 * 获取透明度策略信息
 *
 * @param type - 组件类型
 * @returns 策略配置对象
 */
export function getTransparencyStrategy(type: TransparencyType): TransparencyStrategy {
  return TRANSPARENCY_STRATEGY[type]
}

/**
 * 获取所有透明度策略
 *
 * @returns 所有策略配置
 */
export function getAllTransparencyStrategies(): Record<TransparencyType, TransparencyStrategy> {
  return { ...TRANSPARENCY_STRATEGY }
}

// 全局状态
let globalConfig: TransparencyConfig | null = null

/**
 * 透明度管理组合式函数
 * 提供全局透明度设置管理和智能透明度计算
 *
 * @returns 透明度相关状态和方法
 */
export function useTransparency() {
  const config = ref<TransparencyConfig>(
    globalConfig || {
      enabled: false,
      level: 100,
    }
  )

  /**
   * 从 localStorage 加载配置
   */
  function loadConfig(): TransparencyConfig {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as TransparencyConfig
        // 验证配置有效性
        if (
          typeof parsed.enabled === 'boolean' &&
          typeof parsed.level === 'number' &&
          parsed.level >= 0 &&
          parsed.level <= 100
        ) {
          return parsed
        }
      }
    } catch (error) {
      console.error('Failed to load transparency config:', error)
    }

    // 返回默认配置
    return {
      enabled: false,
      level: 100,
    }
  }

  /**
   * 保存配置到 localStorage
   */
  function saveConfig(cfg: TransparencyConfig): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg))
      globalConfig = cfg
    } catch (error) {
      console.error('Failed to save transparency config:', error)
    }
  }

  /**
   * 应用透明度到 DOM
   * 计算并设置所有类型的 CSS 变量
   *
   * @param cfg - 透明度配置
   * @param isDark - 是否为暗色主题
   */
  function applyTransparency(cfg: TransparencyConfig, isDark: boolean = false): void {
    const root = document.documentElement

    // 设置用户配置变量
    root.style.setProperty('--ui-transparency-user', String(cfg.level))
    root.style.setProperty('--ui-transparency-enabled', cfg.enabled ? '1' : '0')

    if (!cfg.enabled) {
      // 禁用透明度: 重置为不透明
      const types: TransparencyType[] = ['normal', 'card', 'article', 'modal', 'navbar']
      types.forEach((type) => {
        root.style.setProperty(`--ui-opacity-${type}`, '1')
      })
      return
    }

    // 计算并设置各类型实际不透明度
    const types: TransparencyType[] = ['normal', 'card', 'article', 'modal', 'navbar']
    types.forEach((type) => {
      const opacity = calculateOpacity(cfg.level, type, isDark)
      root.style.setProperty(`--ui-opacity-${type}`, String(opacity))
    })
  }

  /**
   * 设置透明度配置
   *
   * @param newConfig - 新的配置
   * @param isDark - 是否为暗色主题
   */
  function setTransparency(newConfig: Partial<TransparencyConfig>, isDark: boolean = false): void {
    const updatedConfig: TransparencyConfig = {
      ...config.value,
      ...newConfig,
    }

    // 确保 level 在有效范围内
    updatedConfig.level = Math.max(0, Math.min(100, updatedConfig.level))

    config.value = updatedConfig
    saveConfig(updatedConfig)
    applyTransparency(updatedConfig, isDark)
  }

  /**
   * 设置透明度级别
   *
   * @param level - 透明度级别 (0-100)
   * @param isDark - 是否为暗色主题
   */
  function setTransparencyLevel(level: number, isDark: boolean = false): void {
    setTransparency({ level }, isDark)
  }

  /**
   * 切换透明度启用状态
   *
   * @param isDark - 是否为暗色主题
   */
  function toggleTransparency(isDark: boolean = false): void {
    setTransparency({ enabled: !config.value.enabled }, isDark)
  }

  /**
   * 启用透明度
   *
   * @param isDark - 是否为暗色主题
   */
  function enableTransparency(isDark: boolean = false): void {
    setTransparency({ enabled: true }, isDark)
  }

  /**
   * 禁用透明度
   *
   * @param isDark - 是否为暗色主题
   */
  function disableTransparency(isDark: boolean = false): void {
    setTransparency({ enabled: false }, isDark)
  }

  /**
   * 重置为默认配置
   *
   * @param isDark - 是否为暗色主题
   */
  function resetTransparency(isDark: boolean = false): void {
    const defaultConfig: TransparencyConfig = {
      enabled: false,
      level: 100,
    }
    config.value = defaultConfig
    saveConfig(defaultConfig)
    applyTransparency(defaultConfig, isDark)
  }

  /**
   * 获取指定类型的当前不透明度
   *
   * @param type - 组件类型
   * @param isDark - 是否为暗色主题
   * @returns 当前不透明度
   */
  function getCurrentOpacity(type: TransparencyType, isDark: boolean = false): number {
    return calculateOpacity(config.value.level, type, isDark)
  }

  /**
   * 初始化透明度系统
   *
   * @param isDark - 是否为暗色主题
   */
  function initTransparency(isDark: boolean = false): void {
    const loadedConfig = loadConfig()
    config.value = loadedConfig
    globalConfig = loadedConfig
    applyTransparency(loadedConfig, isDark)
  }

  /**
   * 主题变化时重新应用透明度
   * 当切换 light/dark 主题时调用
   *
   * @param isDark - 是否为暗色主题
   */
  function onThemeChange(isDark: boolean): void {
    applyTransparency(config.value, isDark)
  }

  onMounted(() => {
    // 组件挂载时不需要自动初始化
    // 应在 App.vue 中统一初始化
  })

  return {
    // 状态
    config,
    // 方法
    setTransparency,
    setTransparencyLevel,
    toggleTransparency,
    enableTransparency,
    disableTransparency,
    resetTransparency,
    applyTransparency,
    initTransparency,
    onThemeChange,
    getCurrentOpacity,
    // 工具函数
    calculateOpacity,
    getTransparencyStrategy,
    getAllTransparencyStrategies,
  }
}

export default useTransparency
