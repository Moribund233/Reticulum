import { onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import request from '@/utils/request'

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
    request.post('/api/analytics/track', { path }).catch(() => {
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
export async function getViewStats(days: number = 30) {
  const res = await request.get('/api/analytics/views', { params: { days } })
  return res
}
