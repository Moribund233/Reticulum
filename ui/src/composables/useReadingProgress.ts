import { ref, onMounted, onUnmounted } from 'vue'

/**
 * 阅读进度保存组合式函数
 * @param postId - 文章ID
 * @returns 阅读进度相关状态和方法
 */
export function useReadingProgress(postId: string) {
  const progress = ref(0) // 0-100
  const lastPosition = ref(0)
  const isReady = ref(false)

  const STORAGE_KEY = `reading_progress_${postId}`

  /**
   * 计算阅读进度
   */
  const calculateProgress = (): number => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const docHeight = document.documentElement.scrollHeight - window.innerHeight

    if (docHeight <= 0) return 0

    const currentProgress = Math.round((scrollTop / docHeight) * 100)
    return Math.min(100, Math.max(0, currentProgress))
  }

  /**
   * 保存阅读进度
   */
  const saveProgress = () => {
    if (!isReady.value) return

    const currentProgress = calculateProgress()
    const scrollPosition = window.scrollY

    progress.value = currentProgress
    lastPosition.value = scrollPosition

    const data = {
      postId,
      progress: currentProgress,
      position: scrollPosition,
      timestamp: Date.now()
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (e) {
      console.warn('Failed to save reading progress:', e)
    }
  }

  /**
   * 加载阅读进度
   */
  const loadProgress = (): { progress: number; position: number } | null => {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (!data) return null

      const parsed = JSON.parse(data)

      // 检查是否是同一篇文章（以防ID复用）
      if (parsed.postId !== postId) {
        localStorage.removeItem(STORAGE_KEY)
        return null
      }

      // 检查数据是否过期（7天）
      const maxAge = 7 * 24 * 60 * 60 * 1000
      if (Date.now() - parsed.timestamp > maxAge) {
        localStorage.removeItem(STORAGE_KEY)
        return null
      }

      return {
        progress: parsed.progress || 0,
        position: parsed.position || 0
      }
    } catch (e) {
      console.warn('Failed to load reading progress:', e)
      return null
    }
  }

  /**
   * 恢复阅读位置
   */
  const restorePosition = () => {
    const saved = loadProgress()
    if (saved && saved.position > 0) {
      // 延迟恢复，确保页面渲染完成
      setTimeout(() => {
        window.scrollTo({
          top: saved.position,
          behavior: 'smooth'
        })
        progress.value = saved.progress
      }, 100)
    }
    isReady.value = true
  }

  /**
   * 清除阅读进度
   */
  const clearProgress = () => {
    localStorage.removeItem(STORAGE_KEY)
    progress.value = 0
    lastPosition.value = 0
  }

  /**
   * 滚动事件处理（节流）
   */
  let scrollTimer: number | null = null
  const handleScroll = () => {
    if (scrollTimer) return

    scrollTimer = window.setTimeout(() => {
      saveProgress()
      scrollTimer = null
    }, 500) // 500ms 节流
  }

  onMounted(() => {
    restorePosition()
    window.addEventListener('scroll', handleScroll, { passive: true })
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
    if (scrollTimer) {
      clearTimeout(scrollTimer)
    }
    // 保存最终进度
    saveProgress()
  })

  return {
    progress,
    lastPosition,
    saveProgress,
    loadProgress,
    restorePosition,
    clearProgress
  }
}

/**
 * 获取所有阅读进度
 * @returns 所有文章的阅读进度
 */
export function getAllReadingProgress(): Array<{
  postId: string
  progress: number
  position: number
  timestamp: number
}> {
  const results: Array<{
    postId: string
    progress: number
    position: number
    timestamp: number
  }> = []

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith('reading_progress_')) {
        const data = JSON.parse(localStorage.getItem(key) || '{}')
        if (data.postId && data.timestamp) {
          results.push({
            postId: data.postId,
            progress: data.progress || 0,
            position: data.position || 0,
            timestamp: data.timestamp
          })
        }
      }
    }
  } catch (e) {
    console.warn('Failed to get reading progress:', e)
  }

  return results.sort((a, b) => b.timestamp - a.timestamp)
}

/**
 * 清理过期的阅读进度
 * @param maxAgeDays - 最大保留天数
 */
export function cleanupReadingProgress(maxAgeDays = 30): void {
  const maxAge = maxAgeDays * 24 * 60 * 60 * 1000
  const now = Date.now()

  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i)
      if (key?.startsWith('reading_progress_')) {
        const data = JSON.parse(localStorage.getItem(key) || '{}')
        if (now - data.timestamp > maxAge) {
          localStorage.removeItem(key)
        }
      }
    }
  } catch (e) {
    console.warn('Failed to cleanup reading progress:', e)
  }
}
