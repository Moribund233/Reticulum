<script setup lang="ts">
import { onMounted, nextTick } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { useAnalytics } from '@/composables/useAnalytics'
import { useBackground } from '@/composables/useBackground'
import { useTransparency } from '@/composables/useTransparency'
import PwaUpdatePrompt from '@/components/PwaUpdatePrompt.vue'

useAnalytics()

onMounted(() => {
  const { initTheme, isDark } = useTheme()
  initTheme()

  const { initBackground } = useBackground()
  initBackground()

  // 等待 DOM 更新，确保主题已应用
  nextTick(() => {
    // 初始化透明度系统，传入当前主题
    const { initTransparency } = useTransparency()
    initTransparency(isDark.value)
  })
})
</script>

<template>
  <router-view />
  <PwaUpdatePrompt />
</template>

<style>
/* 导入全局样式 */
@import './styles/variables.css';
@import './styles/global.css';
@import './styles/dark-theme.css';
@import './styles/admin.css';

/* 页面过渡动画 */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
