<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/composables/useTheme'
import {
  Monitor, Document, Collection, PriceTag,
  ChatDotSquare, Fold, Expand, Download, FolderOpened, Picture, Upload,
  Sunny, Moon, ArrowLeft, User, Lock, Setting
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const { isDark, toggleTheme } = useTheme()
const mobileMenuOpen = ref(false)

interface MenuItem {
  path: string
  name: string
  icon: string | object
}

const menuItems: MenuItem[] = [
  { path: '/admin', name: '仪表盘', icon: Monitor },
  { path: '/admin/posts', name: '文章管理', icon: Document },
  { path: '/admin/categories', name: '分类管理', icon: Collection },
  { path: '/admin/tags', name: '标签管理', icon: PriceTag },
  { path: '/admin/comments', name: '评论管理', icon: ChatDotSquare },
  { path: '/admin/series', name: '系列管理', icon: FolderOpened },
  { path: '/admin/images', name: '图片管理', icon: Picture },
  { path: '/admin/upload-config', name: '上传配置', icon: Upload },
  { path: '/admin/background-config', name: '背景配置', icon: Picture },
  { path: '/admin/rate-limits', name: '登录限制', icon: Lock },
  { path: '/admin/system', name: '系统管理', icon: Setting },
  { path: '/admin/export', name: '数据导出', icon: Download },
]

const activeMenu = computed(() => {
  const path = route.path
  if (path === '/admin') return '/admin'
  return '/' + path.split('/').slice(0, 3).join('/')
})

const pageTitle = computed(() => {
  const titles: Record<string, string> = {
    '/admin': '仪表盘',
    '/admin/posts': '文章管理',
    '/admin/categories': '分类管理',
    '/admin/tags': '标签管理',
    '/admin/comments': '评论管理',
    '/admin/series': '系列管理',
    '/admin/images': '图片管理',
    '/admin/upload-config': '上传配置',
    '/admin/background-config': '背景配置',
    '/admin/rate-limits': '登录限制',
    '/admin/system': '系统管理',
    '/admin/export': '数据导出',
  }
  return titles[route.path] || '管理后台'
})

function handleLogout() {
  auth.logout()
  router.push('/admin/login')
}

function goBackToSite() {
  router.push('/')
}

onMounted(async () => {
  if (auth.isLoggedIn && !auth.user) {
    await auth.fetchUser()
  }
})
</script>

<template>
  <div class="admin-layout">
    <!-- 顶部导航栏 - 与前台风格一致 -->
    <nav class="admin-navbar">
      <div class="navbar-container">
        <div class="nav-left">
          <button class="menu-toggle" @click="mobileMenuOpen = !mobileMenuOpen">
            <el-icon :size="20">
              <Fold v-if="mobileMenuOpen" />
              <Expand v-else />
            </el-icon>
          </button>
          <router-link to="/admin" class="logo">
            <img src="/favicon.svg" alt="Reticulum" class="logo-img">
            <span>Reticulum</span>
          </router-link>
          <span class="page-title">{{ pageTitle }}</span>
        </div>
        <div class="nav-right">
          <button class="nav-icon-btn" title="切换主题" @click="toggleTheme">
            <el-icon :size="18">
              <Sunny v-if="!isDark" />
              <Moon v-else />
            </el-icon>
          </button>
          <button class="nav-icon-btn" title="返回前台" @click="goBackToSite">
            <el-icon :size="18"><ArrowLeft /></el-icon>
          </button>
          <el-dropdown trigger="click">
            <span class="user-info">
              <el-avatar :size="32" :icon="User" />
              <span class="username">{{ auth.displayName }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">
                  <el-icon><ArrowLeft /></el-icon> 退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </nav>

    <div class="admin-body">
      <!-- 侧边栏菜单 -->
      <aside class="admin-sidebar" :class="{ open: mobileMenuOpen }">
        <div class="sidebar-content">
          <div class="menu-section">
            <div class="menu-label">内容管理</div>
            <nav class="menu-list">
              <router-link
                v-for="item in menuItems"
                :key="item.path"
                :to="item.path"
                class="menu-item"
                :class="{ active: activeMenu === item.path }"
                @click="mobileMenuOpen = false"
              >
                <el-icon :size="18"><component :is="item.icon" /></el-icon>
                <span>{{ item.name }}</span>
              </router-link>
            </nav>
          </div>
        </div>
      </aside>

      <!-- 遮罩层 -->
      <div
        v-if="mobileMenuOpen"
        class="sidebar-overlay"
        @click="mobileMenuOpen = false"
      />

      <!-- 主内容区 -->
      <main class="admin-main">
        <div class="main-container">
          <router-view />
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 顶部导航栏 - 与前台一致的毛玻璃效果 */
.admin-navbar {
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
  max-width: 1400px;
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
  gap: var(--space-lg);
}

.menu-toggle {
  display: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  transition: all var(--transition-fast);
}

.menu-toggle:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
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

.page-title {
  font-size: 1rem;
  color: var(--text-secondary);
  font-weight: 500;
  padding-left: var(--space-lg);
  border-left: 1px solid var(--border-color);
}

.nav-right {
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

.user-info {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
  margin-left: var(--space-sm);
}

.user-info:hover {
  background: var(--bg-tertiary);
}

.username {
  font-size: 0.9rem;
  color: var(--text-primary);
  font-weight: 500;
}

/* 主体布局 */
.admin-body {
  display: flex;
  flex: 1;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  padding: var(--space-xl) var(--space-lg);
  gap: var(--space-2xl);
}

/* 侧边栏 */
.admin-sidebar {
  width: 240px;
  flex-shrink: 0;
}

.sidebar-content {
  position: sticky;
  top: 88px;
}

.menu-section {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
}

.menu-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-md);
  padding-left: var(--space-sm);
}

.menu-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 0.95rem;
  font-weight: 500;
  transition: all var(--transition-fast);
  text-decoration: none;
}

.menu-item:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.menu-item.active {
  background: var(--primary-light);
  color: var(--primary-color);
}

.menu-item .el-icon {
  flex-shrink: 0;
}

/* 主内容区 */
.admin-main {
  flex: 1;
  min-width: 0;
}

.main-container {
  max-width: 100%;
}

/* 遮罩层 */
.sidebar-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 90;
  backdrop-filter: blur(4px);
}

/* 响应式 */
@media (max-width: 1024px) {
  .admin-body {
    gap: var(--space-xl);
  }

  .admin-sidebar {
    width: 200px;
  }
}

@media (max-width: 768px) {
  .menu-toggle {
    display: flex;
  }

  .page-title {
    display: none;
  }

  .username {
    display: none;
  }

  .admin-sidebar {
    position: fixed;
    left: 0;
    top: 64px;
    bottom: 0;
    width: 260px;
    background: var(--bg-primary);
    z-index: 95;
    transform: translateX(-100%);
    transition: transform var(--transition-normal);
    padding: var(--space-lg);
    overflow-y: auto;
  }

  .admin-sidebar.open {
    transform: translateX(0);
  }

  .sidebar-content {
    position: static;
  }

  .menu-section {
    box-shadow: none;
    border: none;
    padding: 0;
  }

  .sidebar-overlay {
    display: block;
  }

  .admin-body {
    padding: var(--space-lg);
  }
}
</style>
