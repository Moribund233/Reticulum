<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { User, Lock, View, Hide } from '@element-plus/icons-vue'

const router = useRouter()
const auth = useAuthStore()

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
    <div class="login-container">
      <div class="login-header">
        <div class="logo">
          <div class="logo-icon">R</div>
        </div>
        <h1 class="title">Reticulum 管理后台</h1>
        <p class="subtitle">请输入管理员账户信息登录</p>
      </div>

      <el-form
        class="login-form"
        @submit.prevent="handleLogin"
        @keyup.enter="handleLogin"
      >
        <el-form-item>
          <el-input
            v-model="form.usernameOrEmail"
            placeholder="用户名或邮箱"
            :prefix-icon="User"
            size="large"
            clearable
          />
        </el-form-item>

        <el-form-item>
          <el-input
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="密码"
            :prefix-icon="Lock"
            size="large"
            clearable
          >
            <template #suffix>
              <el-icon
                class="password-toggle"
                @click="showPassword = !showPassword"
              >
                <View v-if="showPassword" />
                <Hide v-else />
              </el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item v-if="errorMsg">
          <el-alert :title="errorMsg" type="error" :closable="false" show-icon />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="login-btn"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-footer">
        <router-link to="/">返回前台</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-container {
  width: 420px;
  max-width: 100%;
  background: #fff;
  border-radius: 16px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.logo {
  margin-bottom: 16px;
}

.logo-icon {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #409eff, #a855f7);
  border-radius: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 2rem;
  font-weight: 700;
}

.title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #303133;
  margin: 0 0 8px;
}

.subtitle {
  font-size: 0.9rem;
  color: #909399;
  margin: 0;
}

.login-form {
  margin-bottom: 24px;
}

.login-form :deep(.el-input__wrapper) {
  border-radius: 8px;
}

.password-toggle {
  cursor: pointer;
  color: #909399;
}

.login-btn {
  width: 100%;
  height: 44px;
  font-size: 1rem;
  border-radius: 8px;
}

.login-footer {
  text-align: center;
}

.login-footer a {
  color: #909399;
  text-decoration: none;
  font-size: 0.9rem;
  transition: color 0.2s;
}

.login-footer a:hover {
  color: #409eff;
}
</style>
