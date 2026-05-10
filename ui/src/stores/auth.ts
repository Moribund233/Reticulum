import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/api/auth'
import type { User, LoginResponse } from '@/types'

/**
 * 认证状态管理
 */
export const useAuthStore = defineStore('auth', () => {
  // 状态
  const token = ref<string | null>(null)
  const user = ref<User | null>(null)
  const loading = ref(false)
  const userFetched = ref(false) // 标记是否已获取过用户信息

  // 计算属性
  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const displayName = computed(() => user.value?.displayName || user.value?.username || '')

  /**
   * 登录
   * @param usernameOrEmail 用户名或邮箱
   * @param password 密码
   */
  async function login(usernameOrEmail: string, password: string) {
    loading.value = true
    try {
      const res = await authApi.login(usernameOrEmail, password)
      const data = res.data as LoginResponse
      token.value = data.token
      user.value = data.user as User
      return true
    } catch {
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取当前用户信息
   */
  async function fetchUser() {
    if (!token.value || userFetched.value) return !!user.value
    try {
      const res = await authApi.getCurrentUser()
      user.value = res.data as User
      userFetched.value = true
      return true
    } catch {
      token.value = null
      user.value = null
      userFetched.value = true
      return false
    }
  }

  /**
   * 退出登录
   */
  function logout() {
    token.value = null
    user.value = null
    userFetched.value = false
  }

  return {
    token,
    user,
    loading,
    isLoggedIn,
    isAdmin,
    displayName,
    login,
    fetchUser,
    logout,
    userFetched
  }
}, {
  persist: {
    key: 'auth',
    storage: localStorage,
    pick: ['token', 'user']
  }
})
