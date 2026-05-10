<script setup lang="ts">
import { useRouter } from 'vue-router'
import { House, ArrowLeft, Search } from '@element-plus/icons-vue'

const router = useRouter()

function goHome() {
  router.push('/')
}

function goBack() {
  router.back()
}

function goSearch() {
  router.push('/search')
}
</script>

<template>
  <div class="not-found">
    <div class="error-container">
      <!-- 404 数字 -->
      <div class="error-code">
        <span class="digit">4</span>
        <div class="digit-icon">
          <el-icon :size="80"><Search /></el-icon>
        </div>
        <span class="digit">4</span>
      </div>

      <!-- 错误信息 -->
      <h1 class="error-title">页面未找到</h1>
      <p class="error-description">
        抱歉，您访问的页面不存在或已被移除。
        <br>
        您可以尝试搜索相关内容，或返回首页。
      </p>

      <!-- 操作按钮 -->
      <div class="error-actions">
        <el-button type="primary" :icon="House" size="large" @click="goHome">
          返回首页
        </el-button>
        <el-button :icon="ArrowLeft" size="large" @click="goBack">
          返回上页
        </el-button>
        <el-button :icon="Search" size="large" @click="goSearch">
          搜索内容
        </el-button>
      </div>

      <!-- 装饰元素 -->
      <div class="decoration">
        <div class="circle circle-1"></div>
        <div class="circle circle-2"></div>
        <div class="circle circle-3"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--el-bg-color) 0%, var(--el-fill-color-light) 100%);
  padding: 20px;
}

.error-container {
  text-align: center;
  position: relative;
  max-width: 600px;
  padding: 40px;
}

.error-code {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-bottom: 32px;
}

.digit {
  font-size: 120px;
  font-weight: 700;
  color: var(--el-color-primary);
  line-height: 1;
  text-shadow: 4px 4px 0 var(--el-color-primary-light-9);
}

.digit-icon {
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-color-primary-light-9);
  border-radius: 50%;
  color: var(--el-color-primary);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.05);
    opacity: 0.8;
  }
}

.error-title {
  font-size: 2rem;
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
}

.decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: -1;
}

.circle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.1;
}

.circle-1 {
  width: 300px;
  height: 300px;
  background: var(--el-color-primary);
  top: -100px;
  right: -100px;
}

.circle-2 {
  width: 200px;
  height: 200px;
  background: var(--el-color-success);
  bottom: -50px;
  left: -50px;
}

.circle-3 {
  width: 150px;
  height: 150px;
  background: var(--el-color-warning);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

@media (max-width: 768px) {
  .digit {
    font-size: 80px;
  }

  .digit-icon {
    width: 70px;
    height: 70px;
  }

  .digit-icon .el-icon {
    font-size: 40px !important;
  }

  .error-title {
    font-size: 1.5rem;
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
