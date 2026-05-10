<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search, Sunny, Moon, User } from '@element-plus/icons-vue'
import { useTheme } from '@/composables/useTheme'
import PageSettingsPanel from '@/components/PageSettingsPanel.vue'

const router = useRouter()
const route = useRoute()
const { isDark, toggleTheme } = useTheme()
const searchVisible = ref(false)
const searchQuery = ref('')
const pageSettingsRef = ref<InstanceType<typeof PageSettingsPanel> | null>(null)

/**
 * 打开搜索
 */
function openSearch() {
  searchVisible.value = true
}

/**
 * 执行搜索
 */
function handleSearch() {
  if (searchQuery.value.trim()) {
    router.push({ path: '/search', query: { q: searchQuery.value } })
    searchVisible.value = false
    searchQuery.value = ''
  }
}

const navItems = [
  { name: '首页', path: '/' },
  { name: '系列', path: '/series' },
  { name: '归档', path: '/archive' },
  { name: '相册', path: '/gallery' },
  { name: 'Hello', path: '/about' },
]

/**
 * 检查路由是否活跃
 * @param path - 路由路径
 * @returns 是否活跃
 */
function isActive(path: string): boolean {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}
</script>

<template>
  <nav class="navbar">
    <div class="navbar-container">
      <div class="nav-left">
        <router-link to="/" class="logo">
          <img src="/favicon.svg" alt="Reticulum" class="logo-img">
          <span>Reticulum</span>
        </router-link>
        <ul class="nav-menu">
          <li v-for="item in navItems" :key="item.path">
            <router-link
              :to="item.path"
              :class="{ active: isActive(item.path) }"
            >
              {{ item.name }}
            </router-link>
          </li>
        </ul>
      </div>
      <div class="nav-right">
        <router-link to="/admin/login" class="nav-icon-btn" title="管理后台">
          <el-icon :size="20">
            <User />
          </el-icon>
        </router-link>
        <PageSettingsPanel ref="pageSettingsRef" />
        <button class="nav-icon-btn" title="切换主题" @click="toggleTheme">
          <el-icon :size="20">
            <Sunny v-if="!isDark" />
            <Moon v-else />
          </el-icon>
        </button>
        <button class="nav-icon-btn" title="搜索" @click="openSearch">
          <el-icon :size="20">
            <Search />
          </el-icon>
        </button>
      </div>
    </div>

    <!-- 搜索对话框 -->
    <el-dialog
      v-model="searchVisible"
      title="搜索文章"
      width="500px"
      :show-close="true"
      append-to-body
      :z-index="2000"
    >
      <el-input
        v-model="searchQuery"
        placeholder="输入关键词搜索..."
        size="large"
        @keyup.enter="handleSearch"
      >
        <template #append>
          <el-button @click="handleSearch">
            <el-icon><Search /></el-icon>
          </el-button>
        </template>
      </el-input>
    </el-dialog>
  </nav>
</template>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-navbar, 0.85));
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border-color);
  transition: background var(--transition-normal);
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

.nav-left {
  display: flex;
  align-items: center;
  gap: var(--space-xl);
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
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  object-fit: contain;
}

.nav-menu {
  display: flex;
  gap: var(--space-lg);
  list-style: none;
}

.nav-menu a {
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 0.95rem;
  font-weight: 500;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.nav-menu a:hover,
.nav-menu a.active {
  color: var(--primary-color);
  background: var(--primary-light);
}

.nav-right {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.nav-icon-btn {
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition: all var(--transition-fast);
  text-decoration: none;
}

.nav-icon-btn:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

@media (max-width: 640px) {
  .nav-menu {
    display: none;
  }
}
</style>
