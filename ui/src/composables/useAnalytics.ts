import { onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { post, get } from '@/utils/request'
import type { BackendApiResponse } from '@/types'

interface ViewStats {
  total: number
  dailyViews: { date: string; count: number }[]
}

let initialized = false

/**
 * 页面访问追踪
 * 自动记录页面访问，使用防抖避免重复记录
 */
export function useAnalytics() {
  const route = useRoute()
  let timer: ReturnType<typeof setTimeout> | null = null

  function track() {
    const path = route.path
    post('/analytics/track', { path }).catch(() => {
      // 静默失败，不影响用户体验
    })
  }

  function debouncedTrack() {
    if (timer) clearTimeout(timer)
    timer = setTimeout(track, 1000)
  }

  onMounted(() => {
    if (!initialized) {
      initialized = true
      debouncedTrack()
    }
  })

  onUnmounted(() => {
    if (timer) clearTimeout(timer)
  })

  return { track }
}

/**
 * 获取访问统计数据（管理员）
 */
export async function getViewStats(days: number = 30): Promise<BackendApiResponse<ViewStats>> {
  return get('/analytics/views', { params: { days } })
}
