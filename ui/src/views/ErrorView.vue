<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { House, RefreshLeft, Warning, CircleClose } from '@element-plus/icons-vue'
import AppNavbar from '@/components/AppNavbar.vue'
import { useErrorSEO } from '@/composables/useSEO'

/**
 * 组件属性
 */
const props = defineProps<{
  code?: number
  message?: string
}>()

const route = useRoute()
const router = useRouter()

/**
 * 错误代码
 */
const errorCode = computed(() => {
  return props.code || Number(route.query.code) || 404
})

// 设置错误页 SEO
useErrorSEO(errorCode)

/**
 * 错误信息
 */
const errorMessage = computed(() => {
  if (props.message) return props.message

  const messages: Record<number, string> = {
    404: '页面未找到',
    500: '服务器内部错误',
    403: '访问被拒绝',
    401: '未授权访问'
  }
  return messages[errorCode.value] || '发生未知错误'
})

/**
 * 错误描述
 */
const errorDescription = computed(() => {
  const descriptions: Record<number, string> = {
    404: '抱歉，您访问的页面不存在或已被移除。',
    500: '抱歉，服务器遇到了问题，请稍后重试。',
    403: '抱歉，您没有权限访问此页面。',
    401: '抱歉，您需要先登录才能访问此页面。'
  }
  return descriptions[errorCode.value] || '抱歉，发生了意外错误。'
})

/**
 * 返回首页
 */
function goHome() {
  router.push('/')
}

/**
 * 刷新页面
 */
function refresh() {
  window.location.reload()
}

/**
 * 返回上一页
 */
function goBack() {
  router.back()
}
</script>

<template>
  <div class="error-page">
    <AppNavbar />

    <main class="error-container">
      <div class="error-content">
        <!-- 错误图标 -->
        <div class="error-icon">
          <el-icon v-if="errorCode === 404" size="80" color="#909399">
            <Warning />
          </el-icon>
          <el-icon v-else-if="errorCode === 500" size="80" color="#f56c6c">
            <CircleClose />
          </el-icon>
          <el-icon v-else size="80" color="#e6a23c">
            <Warning />
          </el-icon>
        </div>

        <!-- 错误代码 -->
        <h1 class="error-code">{{ errorCode }}</h1>

        <!-- 错误标题 -->
        <h2 class="error-title">{{ errorMessage }}</h2>

        <!-- 错误描述 -->
        <p class="error-description">{{ errorDescription }}</p>

        <!-- 操作按钮 -->
        <div class="error-actions">
          <el-button type="primary" size="large" @click="goHome">
            <el-icon><House /></el-icon>
            返回首页
          </el-button>
          <el-button v-if="errorCode === 500" size="large" @click="refresh">
            <el-icon><RefreshLeft /></el-icon>
            刷新页面
          </el-button>
          <el-button v-else size="large" @click="goBack">
            <el-icon><RefreshLeft /></el-icon>
            返回上一页
          </el-button>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.error-page {
  min-height: 100vh;
  background: var(--bg-primary);
}

.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 64px);
  padding: var(--space-xl);
}

.error-content {
  text-align: center;
  max-width: 500px;
}

.error-icon {
  margin-bottom: var(--space-lg);
}

.error-code {
  font-size: 6rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1;
  margin-bottom: var(--space-md);
  opacity: 0.8;
}

.error-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: var(--space-md);
}

.error-description {
  font-size: 1rem;
  color: var(--text-secondary);
  margin-bottom: var(--space-xl);
  line-height: 1.6;
}

.error-actions {
  display: flex;
  gap: var(--space-md);
  justify-content: center;
  flex-wrap: wrap;
}

.error-actions .el-button {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

@media (max-width: 768px) {
  .error-code {
    font-size: 4rem;
  }

  .error-title {
    font-size: 1.25rem;
  }

  .error-actions {
    flex-direction: column;
  }

  .error-actions .el-button {
    width: 100%;
    justify-content: center;
  }
}
</style>
