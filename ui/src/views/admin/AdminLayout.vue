<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  Monitor, Document, Collection, PriceTag,
  ChatDotSquare, Setting, Expand, Fold, Download, FolderOpened, Picture, Upload
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const isCollapsed = ref(false)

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
  { path: '/admin/export', name: '数据导出', icon: Download },
]

const activeMenu = computed(() => {
  const path = route.path
  if (path === '/admin') return '/admin'
  return '/' + path.split('/').slice(0, 3).join('/')
})

function handleMenuSelect(index: string) {
  router.push(index)
}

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
    <!-- 侧边栏 -->
    <el-menu
      :default-active="activeMenu"
      :collapse="isCollapsed"
      :collapse-transition="false"
      class="admin-sidebar"
      router
      @select="handleMenuSelect"
    >
      <div class="sidebar-header">
        <div v-if="!isCollapsed" class="sidebar-brand">
          <img src="/favicon.svg" alt="Reticulum" class="brand-img">
          <span>Reticulum</span>
        </div>
        <div v-else class="sidebar-brand-collapsed">
          <img src="/favicon.svg" alt="Reticulum" class="brand-img-small">
        </div>
      </div>

      <el-menu-item
        v-for="item in menuItems"
        :key="item.path"
        :index="item.path"
      >
        <el-icon><component :is="item.icon" /></el-icon>
        <template #title>{{ item.name }}</template>
      </el-menu-item>

      <!-- 底部区域 -->
      <div class="sidebar-footer">
        <el-menu-item index="/">
          <el-icon><Setting /></el-icon>
          <template #title>返回前台</template>
        </el-menu-item>
      </div>
    </el-menu>

    <!-- 主内容区 -->
    <div class="admin-main" :class="{ collapsed: isCollapsed }">
      <!-- 顶栏 -->
      <header class="admin-header">
        <div class="header-left">
          <el-button
            :icon="isCollapsed ? Expand : Fold"
            text
            @click="isCollapsed = !isCollapsed"
          />
          <el-breadcrumb>
            <el-breadcrumb-item :to="{ path: '/admin' }">管理后台</el-breadcrumb-item>
            <el-breadcrumb-item v-if="route.meta?.title">
              {{ route.meta.title as string }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-button text @click="goBackToSite">返回前台</el-button>
          <el-dropdown trigger="click">
            <span class="user-info">
              <el-avatar :size="32">{{ auth.displayName.charAt(0).toUpperCase() }}</el-avatar>
              <span class="username">{{ auth.displayName }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <!-- 页面内容 -->
      <main class="admin-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: #f5f7fa;
}

.admin-sidebar {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 100;
  overflow-y: auto;
  overflow-x: hidden;
  border-right: 1px solid var(--el-border-color-light, #e4e7ed);
  background: var(--el-bg-color, #fff);
  transition: width var(--el-transition-duration, 0.3s);
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid var(--el-border-color-light, #e4e7ed);
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--el-text-color-primary, #303133);
}

.brand-img {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-img-small {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  object-fit: contain;
}

.sidebar-footer {
  position: absolute;
  bottom: 0;
  width: 100%;
  border-top: 1px solid var(--el-border-color-light, #e4e7ed);
}

.admin-main {
  flex: 1;
  margin-left: 200px;
  transition: margin-left var(--el-transition-duration, 0.3s);
  display: flex;
  flex-direction: column;
}

.admin-main.collapsed {
  margin-left: 64px;
}

.admin-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  background: var(--el-bg-color, #fff);
  border-bottom: 1px solid var(--el-border-color-light, #e4e7ed);
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.user-info:hover {
  background: var(--el-fill-color-light, #f5f7fa);
}

.username {
  font-size: 0.9rem;
  color: var(--el-text-color-primary, #303133);
}

.admin-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

:deep(.el-menu) {
  border-right: none;
}
</style>
