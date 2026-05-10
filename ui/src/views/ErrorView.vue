<script setup lang="ts">
import { useRouter } from 'vue-router'
import { House, RefreshRight, Warning } from '@element-plus/icons-vue'

interface Props {
  code?: number
  title?: string
  message?: string
}

const props = withDefaults(defineProps<Props>(), {
  code: 500,
  title: '服务器错误',
  message: '抱歉，服务器出现了一些问题。请稍后再试，或联系管理员。'
})

const router = useRouter()

function goHome() {
  router.push('/')
}

function refreshPage() {
  window.location.reload()
}
</script>

<template>
  <div class="error-page">
    <div class="error-container">
      <!-- 错误图标 -->
      <div class="error-icon">
        <el-icon :size="80" color="var(--el-color-danger)">
          <Warning />
        </el-icon>
      </div>

      <!-- 错误代码 -->
      <div class="error-code">{{ code }}</div>

      <!-- 错误信息 -->
      <h1 class="error-title">{{ title }}</h1>
      <p class="error-description">{{ message }}</p>

      <!-- 操作按钮 -->
      <div class="error-actions">
        <el-button type="primary" :icon="RefreshRight" size="large" @click="refreshPage">
          刷新页面
        </el-button>
        <el-button :icon="House" size="large" @click="goHome">
          返回首页
        </el-button>
      </div>

      <!-- 技术提示 -->
      <div class="tech-tips">
        <el-divider>技术信息</el-divider>
        <p class="tips-text">
          如果问题持续存在，请尝试清除浏览器缓存或稍后再访问。
          <br>
          错误代码: <code>{{ code }}</code> | 时间: <code>{{ new Date().toLocaleString('zh-CN') }}</code>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--el-bg-color) 0%, var(--el-fill-color-light) 100%);
  padding: 20px;
}

.error-container {
  text-align: center;
  max-width: 600px;
  padding: 40px;
}

.error-icon {
  margin-bottom: 24px;
  animation: shake 0.5s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
  20%, 40%, 60%, 80% { transform: translateX(5px); }
}

.error-code {
  font-size: 100px;
  font-weight: 700;
  color: var(--el-color-danger);
  line-height: 1;
  margin-bottom: 16px;
  text-shadow: 4px 4px 0 var(--el-color-danger-light-9);
}

.error-title {
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 0 0 16px 0;
}

.error-description {
  font-size: 1rem;
  color: var(--el-text-color-secondary);
  line-height: 1.8;
  margin: 0 0 32px 0;
}

.error-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 40px;
}

.tech-tips {
  background: var(--el-fill-color-light);
  border-radius: 8px;
  padding: 20px;
}

.tech-tips :deep(.el-divider__text) {
  color: var(--el-text-color-secondary);
  font-size: 0.875rem;
}

.tips-text {
  font-size: 0.875rem;
  color: var(--el-text-color-secondary);
  line-height: 1.8;
  margin: 0;
}

code {
  background: var(--el-bg-color);
  padding: 2px 8px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 0.875rem;
  color: var(--el-color-danger);
}

@media (max-width: 768px) {
  .error-code {
    font-size: 72px;
  }

  .error-title {
    font-size: 1.25rem;
  }

  .error-actions {
    flex-direction: column;
    align-items: center;
  }

  .error-actions .el-button {
    width: 200px;
  }
}
</style>
