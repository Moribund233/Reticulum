import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/post/:slug',
      name: 'post-detail',
      component: () => import('@/views/PostDetailView.vue'),
    },
    {
      path: '/category',
      name: 'category',
      component: () => import('@/views/CategoryView.vue'),
    },
    {
      path: '/category/:slug',
      name: 'category-detail',
      component: () => import('@/views/CategoryView.vue'),
    },
    {
      path: '/tag/:slug',
      name: 'tag',
      component: () => import('@/views/CategoryView.vue'),
    },
    {
      path: '/search',
      name: 'search',
      component: () => import('@/views/SearchView.vue'),
    },
    {
      path: '/series',
      name: 'series',
      component: () => import('@/views/SeriesListView.vue'),
    },
    {
      path: '/series/:slug',
      name: 'series-detail',
      component: () => import('@/views/SeriesDetailView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('@/views/AboutView.vue'),
    },
    {
      path: '/archive',
      name: 'archive',
      component: () => import('@/views/ArchiveView.vue'),
    },
    {
      path: '/gallery',
      name: 'gallery',
      component: () => import('@/views/GalleryView.vue'),
    },
    {
      path: '/error',
      name: 'error',
      component: () => import('@/views/ErrorView.vue'),
      props: (route) => ({
        code: Number(route.query.code) || 500,
        title: route.query.title as string,
        message: route.query.message as string
      })
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
    },

    // ===== 管理后台路由 =====
    {
      path: '/admin/login',
      name: 'admin-login',
      component: () => import('@/views/admin/LoginView.vue'),
      meta: { title: '登录', noAuth: true },
    },
    {
      path: '/admin',
      component: () => import('@/views/admin/AdminLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'admin-dashboard',
          component: () => import('@/views/admin/DashboardView.vue'),
          meta: { title: '仪表盘' },
        },
        {
          path: 'posts',
          name: 'admin-posts',
          component: () => import('@/views/admin/PostListView.vue'),
          meta: { title: '文章管理' },
        },
        {
          path: 'posts/create',
          name: 'admin-post-create',
          component: () => import('@/views/admin/PostEditView.vue'),
          meta: { title: '写文章' },
        },
        {
          path: 'posts/edit/:id',
          name: 'admin-post-edit',
          component: () => import('@/views/admin/PostEditView.vue'),
          meta: { title: '编辑文章' },
        },
        {
          path: 'categories',
          name: 'admin-categories',
          component: () => import('@/views/admin/CategoryView.vue'),
          meta: { title: '分类管理' },
        },
        {
          path: 'tags',
          name: 'admin-tags',
          component: () => import('@/views/admin/TagView.vue'),
          meta: { title: '标签管理' },
        },
        {
          path: 'comments',
          name: 'admin-comments',
          component: () => import('@/views/admin/CommentView.vue'),
          meta: { title: '评论管理' },
        },
        {
          path: 'series',
          name: 'admin-series',
          component: () => import('@/views/admin/SeriesManageView.vue'),
          meta: { title: '系列管理' },
        },
        {
          path: 'images',
          name: 'admin-images',
          component: () => import('@/views/admin/ImageManagerView.vue'),
          meta: { title: '图片管理' },
        },
        {
          path: 'export',
          name: 'admin-export',
          component: () => import('@/views/admin/ExportView.vue'),
          meta: { title: '数据导出' },
        },
        {
          path: 'upload-config',
          name: 'admin-upload-config',
          component: () => import('@/views/admin/UploadConfigView.vue'),
          meta: { title: '上传配置' },
        },
        {
          path: 'background-config',
          name: 'admin-background-config',
          component: () => import('@/views/admin/BackgroundConfigView.vue'),
          meta: { title: '背景配置' },
        },
        {
          path: 'rate-limits',
          name: 'admin-rate-limits',
          component: () => import('@/views/admin/RateLimitsView.vue'),
          meta: { title: '登录限制' },
        },
        {
          path: 'system',
          name: 'admin-system',
          component: () => import('@/views/admin/SystemManagerView.vue'),
          meta: { title: '系统管理' },
        },
      ],
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

/**
 * 路由守卫 - 检查认证状态
 */
router.beforeEach((to, _from) => {
  const auth = useAuthStore()

  // 不需要认证的路由
  if (to.meta.noAuth) {
    return true
  }

  // 需要认证的 admin 路由
  if (to.meta.requiresAuth) {
    if (!auth.isLoggedIn) {
      return { name: 'admin-login', query: { redirect: to.fullPath } }
    }

    // 检查是否管理员（使用已缓存的用户信息）
    if (!auth.isAdmin) {
      return { name: 'error', query: { code: '403', message: '需要管理员权限' } }
    }

    // 如果已登录但没有用户信息，异步获取（不阻塞路由跳转）
    if (!auth.user && !auth.userFetched) {
      auth.fetchUser()
    }
  }

  return true
})

export default router
