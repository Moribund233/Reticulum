import { ref, onMounted } from 'vue'
import { useTransparency } from './useTransparency'

type Theme = 'light' | 'dark' | 'auto'

const STORAGE_KEY = 'reticulum-theme'

/**
 * 主题管理组合式函数
 * @returns 主题相关状态和方法
 */
export function useTheme() {
  const theme = ref<Theme>('auto')
  const isDark = ref(false)

  /**
   * 获取系统主题偏好
   * @returns 是否为暗色主题
   */
  function getSystemTheme(): boolean {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  }

  /**
   * 应用主题到 DOM
   * @param dark - 是否为暗色主题
   */
  function applyTheme(dark: boolean) {
    isDark.value = dark
    if (dark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }

    // 通知透明度系统主题已变化
    const { onThemeChange } = useTransparency()
    onThemeChange(dark)
  }

  /**
   * 设置主题
   * @param newTheme - 新主题
   */
  function setTheme(newTheme: Theme) {
    theme.value = newTheme
    localStorage.setItem(STORAGE_KEY, newTheme)

    if (newTheme === 'auto') {
      applyTheme(getSystemTheme())
    } else {
      applyTheme(newTheme === 'dark')
    }
  }

  /**
   * 切换主题
   */
  function toggleTheme() {
    const themes: Theme[] = ['light', 'dark', 'auto']
    const currentIndex = themes.indexOf(theme.value)
    const nextIndex = (currentIndex + 1) % themes.length
    const nextTheme: Theme = themes[nextIndex] ?? 'auto'
    setTheme(nextTheme)
  }

  /**
   * 初始化主题
   */
  function initTheme() {
    const savedTheme = localStorage.getItem(STORAGE_KEY) as Theme | null
    if (savedTheme && ['light', 'dark', 'auto'].includes(savedTheme)) {
      setTheme(savedTheme)
    } else {
      setTheme('auto')
    }

    // 监听系统主题变化
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mediaQuery.addEventListener('change', (e) => {
      if (theme.value === 'auto') {
        applyTheme(e.matches)
      }
    })
  }

  onMounted(() => {
    initTheme()
  })

  return {
    theme,
    isDark,
    setTheme,
    toggleTheme,
    initTheme,
  }
}
