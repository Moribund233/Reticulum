<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElNotification } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const installPrompt = ref<BeforeInstallPromptEvent | null>(null)
const showInstall = ref(false)

onMounted(() => {
  // 监听 Service Worker 更新
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      ElNotification({
        title: '更新可用',
        message: '新版本已准备就绪，请刷新页面',
        type: 'success',
        duration: 8000,
        showClose: true,
        onClick: () => window.location.reload()
      })
    })
  }

  // 监听 PWA 安装提示
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installPrompt.value = e as BeforeInstallPromptEvent
    showInstall.value = true
  })

  window.addEventListener('appinstalled', () => {
    showInstall.value = false
    ElNotification({
      title: '安装成功',
      message: 'Reticulum Blog 已添加到主屏幕',
      type: 'success',
      duration: 3000
    })
  })
})

async function handleInstall() {
  if (!installPrompt.value) return
  await installPrompt.value.prompt()
  const result = await installPrompt.value.userChoice
  if (result.outcome === 'accepted') {
    showInstall.value = false
  }
}
</script>

<template>
  <div v-if="showInstall" class="pwa-install-bar">
    <span class="install-text">安装应用，获得更好的浏览体验</span>
    <el-button size="small" type="primary" :icon="Refresh" @click="handleInstall">
      安装
    </el-button>
    <el-button size="small" text @click="showInstall = false">稍后</el-button>
  </div>
</template>

<style scoped>
.pwa-install-bar {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
}

.install-text {
  font-size: 0.9rem;
  color: var(--text-primary);
}
</style>
