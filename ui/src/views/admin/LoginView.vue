<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/composables/useTheme'
import { User, Lock, View, Hide, Sunny, Moon, ArrowLeft } from '@element-plus/icons-vue'

const router = useRouter()
const auth = useAuthStore()
const { isDark, toggleTheme } = useTheme()

const form = ref({
  usernameOrEmail: '',
  password: ''
})
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  if (!form.value.usernameOrEmail || !form.value.password) {
    errorMsg.value = '请输入用户名和密码'
    return
  }

  loading.value = true
  errorMsg.value = ''

  try {
    const success = await auth.login(form.value.usernameOrEmail, form.value.password)
    if (success) {
      router.push('/admin')
    } else {
      errorMsg.value = '用户名或密码错误'
    }
  } catch {
    errorMsg.value = '登录失败，请检查网络连接'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <!-- 顶部导航 -->
    <nav class="login-navbar">
      <div class="navbar-container">
        <router-link to="/" class="logo">
          <img src="/favicon.svg" alt="Reticulum" class="logo-img">
          <span>Reticulum</span>
        </router-link>
        <div class="nav-actions">
          <button class="nav-icon-btn" title="切换主题" @click="toggleTheme">
            <el-icon :size="18">
              <Sunny v-if="!isDark" />
              <Moon v-else />
            </el-icon>
          </button>
          <router-link to="/" class="nav-link">
            <el-icon :size="16"><ArrowLeft /></el-icon>
            返回首页
          </router-link>
        </div>
      </div>
    </nav>

    <!-- 登录卡片 -->
    <main class="login-main">
      <div class="login-card">
        <div class="login-header">
          <div class="logo-large">
            <img src="/favicon.svg" alt="Reticulum">
          </div>
          <h1 class="title">管理员登录</h1>
          <p class="subtitle">欢迎回来，请输入您的账户信息</p>
        </div>

        <form class="login-form" @submit.prevent="handleLogin">
          <div class="form-group">
            <label class="form-label">用户名或邮箱</label>
            <div class="input-wrapper">
              <el-icon class="input-icon" :size="18"><User /></el-icon>
              <input
                v-model="form.usernameOrEmail"
                type="text"
                placeholder="请输入用户名或邮箱"
                class="form-input"
                @keyup.enter="handleLogin"
              >
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">密码</label>
            <div class="input-wrapper">
              <el-icon class="input-icon" :size="18"><Lock /></el-icon>
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="请输入密码"
                class="form-input"
                @keyup.enter="handleLogin"
              >
              <button
                type="button"
                class="password-toggle"
                @click="showPassword = !showPassword"
              >
                <el-icon :size="16">
                  <View v-if="showPassword" />
                  <Hide v-else />
                </el-icon>
              </button>
            </div>
          </div>

          <div v-if="errorMsg" class="error-message">
            <el-icon :size="14"><i class="el-icon-warning" /></el-icon>
            {{ errorMsg }}
          </div>

          <button
            type="submit"
            class="login-btn"
            :disabled="loading"
          >
            <span v-if="loading" class="loading-spinner" />
            <span v-else>登 录</span>
          </button>
        </form>
      </div>
    </main>

    <!-- 页脚 -->
    <footer class="login-footer">
      <p>Reticulum Blog &copy; {{ new Date().getFullYear() }}</p>
    </footer>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-secondary);
}

/* 顶部导航 */
.login-navbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border-color);
}

.navbar-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 var(--space-lg);
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-weight: 700;
  font-size: 1.25rem;
  color: var(--text-primary);
  text-decoration: none;
}

.logo-img {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.nav-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition: all var(--transition-fast);
}

.nav-icon-btn:hover {
  background: var(--bg-tertiary);
  color: var(--primary-color);
}

.nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 0.9rem;
  font-weight: 500;
  transition: all var(--transition-fast);
  text-decoration: none;
}

.nav-link:hover {
  background: var(--bg-tertiary);
  color: var(--primary-color);
}

/* 主内容区 */
.login-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xl) var(--space-lg);
}

.login-card {
  width: 100%;
  max-width: 420px;
  background: var(--bg-primary);
  border-radius: var(--radius-xl);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border-color);
}

.login-header {
  text-align: center;
  margin-bottom: var(--space-xl);
}

.logo-large {
  margin-bottom: var(--space-lg);
}

.logo-large img {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
}

.title {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 var(--space-sm);
}

.subtitle {
  font-size: 0.95rem;
  color: var(--text-secondary);
  margin: 0;
}

/* 表单 */
.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.form-label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-primary);
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: var(--space-md);
  color: var(--text-muted);
  pointer-events: none;
}

.form-input {
  width: 100%;
  height: 48px;
  padding: 0 var(--space-md) 0 44px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all var(--transition-fast);
}

.form-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.form-input::placeholder {
  color: var(--text-muted);
}

.password-toggle {
  position: absolute;
  right: var(--space-md);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  transition: all var(--transition-fast);
}

.password-toggle:hover {
  color: var(--text-secondary);
  background: var(--bg-tertiary);
}

.error-message {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-sm) var(--space-md);
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: var(--radius-md);
  color: #dc2626;
  font-size: 0.9rem;
}

.login-btn {
  height: 48px;
  border-radius: var(--radius-md);
  background: var(--primary-color);
  color: white;
  font-size: 1rem;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-btn:hover:not(:disabled) {
  background: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(124, 107, 255, 0.3);
}

.login-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 页脚 */
.login-footer {
  padding: var(--space-lg);
  text-align: center;
}

.login-footer p {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin: 0;
}

/* 深色模式适配 */
:global(.dark) .error-message {
  background: rgba(220, 38, 38, 0.1);
  border-color: rgba(220, 38, 38, 0.3);
}

/* 响应式 */
@media (max-width: 480px) {
  .login-card {
    padding: var(--space-xl);
  }

  .title {
    font-size: 1.25rem;
  }
}
</style>
