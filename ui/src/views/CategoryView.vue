<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import CategoryList from '@/components/CategoryList.vue'
import PostCard from '@/components/PostCard.vue'
import RecentPosts from '@/components/RecentPosts.vue'
import { getPostsByCategory, getPosts } from '@/api/posts'
import { getCategories } from '@/api/categories'
import { useCategorySEO, useTagSEO } from '@/composables/useSEO'
import type { Post, Category } from '@/types'

const route = useRoute()
const router = useRouter()

// 设置 SEO
const currentCategoryData = computed(() => {
  const category = categories.value.find(c => c.slug === currentCategory.value)
  return category
})

const currentTagData = computed(() => {
  if (route.name === 'tag') {
    return {
      name: route.params.slug as string,
      slug: route.params.slug as string
    }
  }
  return undefined
})

useCategorySEO(currentCategoryData)
useTagSEO(currentTagData)

const posts = ref<Post[]>([])
const categories = ref<Category[]>([])
const recentPosts = ref<Post[]>([])
const loading = ref(false)
const currentCategory = ref('')
const total = ref(0)
const currentPage = ref(1)
const pageSize = 10

/**
 * 加载分类数据
 */
async function loadCategories() {
  try {
    categories.value = await getCategories()
  } catch (error) {
    console.error('加载分类失败:', error)
  }
}

/**
 * 加载文章列表
 */
async function loadPosts() {
  loading.value = true
  try {
    let res
    if (currentCategory.value) {
      res = await getPostsByCategory(currentCategory.value, currentPage.value, pageSize)
    } else {
      res = await getPosts(currentPage.value, pageSize)
    }
    posts.value = res.data
    total.value = res.total

    // 更新最新文章
    if (currentPage.value === 1) {
      recentPosts.value = res.data.slice(0, 5)
    }
  } catch (error) {
    console.error('加载文章失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 选择分类
 * @param slug - 分类 slug
 */
function handleCategorySelect(slug: string) {
  currentCategory.value = slug
  currentPage.value = 1
  router.push({ path: '/category', query: { slug } })
  loadPosts()
}

/**
 * 处理页码变化
 * @param page - 页码
 */
function handlePageChange(page: number) {
  currentPage.value = page
  loadPosts()
}

/**
 * 获取当前分类名称
 */
function getCurrentCategoryName(): string {
  const category = categories.value.find(c => c.slug === currentCategory.value)
  return category?.name || '全部文章'
}

// 监听路由变化
watch(() => route.query.slug, (newSlug) => {
  currentCategory.value = (newSlug as string) || ''
  loadPosts()
})

onMounted(() => {
  currentCategory.value = (route.query.slug as string) || ''
  loadCategories()
  loadPosts()
})
</script>

<template>
  <div class="category">
    <AppNavbar />

    <main class="main-container">
      <!-- 页面标题 -->
      <header class="page-header">
        <h1 class="page-title">{{ getCurrentCategoryName() }}</h1>
        <p class="page-desc">
          共 {{ total }} 篇文章
        </p>
      </header>

      <!-- 内容区域 -->
      <section class="content-section">
        <CategoryList
          :categories="categories"
          :active-category="currentCategory"
          @select="handleCategorySelect"
        />

        <!-- 文章列表 -->
        <div class="posts-list">
          <PostCard
            v-for="post in posts"
            :key="post.id"
            :post="post"
          />

          <!-- 加载状态 -->
          <div v-if="loading" class="posts-skeleton">
            <el-skeleton
              v-for="i in 3"
              :key="i"
              :rows="3"
              animated
            />
          </div>

          <!-- 空状态 -->
          <el-empty
            v-else-if="posts.length === 0"
            description="暂无文章"
          />

          <!-- 分页 -->
          <div v-if="total > pageSize" class="pagination">
            <el-pagination
              v-model:current-page="currentPage"
              :page-size="pageSize"
              :total="total"
              layout="prev, pager, next"
              @current-change="handlePageChange"
            />
          </div>
        </div>

        <RecentPosts :posts="recentPosts" />
      </section>
    </main>
  </div>
</template>

<style scoped>
.category {
  min-height: 100vh;
}

.main-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: var(--space-2xl) var(--space-lg);
}

.page-header {
  margin-bottom: var(--space-2xl);
  text-align: center;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: var(--space-sm);
}

.page-desc {
  color: var(--text-secondary);
  font-size: 1rem;
}

.content-section {
  display: grid;
  grid-template-columns: 200px 1fr 280px;
  gap: var(--space-2xl);
}

.posts-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.posts-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.posts-skeleton :deep(.el-skeleton) {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  box-shadow: var(--shadow-sm);
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: var(--space-xl);
  padding: var(--space-lg);
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

@media (max-width: 1200px) {
  .content-section {
    grid-template-columns: 1fr 280px;
  }
}

@media (max-width: 900px) {
  .content-section {
    grid-template-columns: 1fr;
  }

  .page-title {
    font-size: 1.5rem;
  }
}
</style>
