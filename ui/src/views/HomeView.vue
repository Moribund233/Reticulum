<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import ProfileCard from '@/components/ProfileCard.vue'
import FeaturedPost from '@/components/FeaturedPost.vue'
import CategoryList from '@/components/CategoryList.vue'
import PostCard from '@/components/PostCard.vue'
import RecentPosts from '@/components/RecentPosts.vue'
import { getPosts, getFeaturedPosts } from '@/api/posts'
import { getCategories } from '@/api/categories'
import { useHomeSEO } from '@/composables/useSEO'
import type { Post, Category } from '@/types'

// 设置首页 SEO
useHomeSEO()

const router = useRouter()

const posts = ref<Post[]>([])
const featuredPosts = ref<Post[]>([])
const categories = ref<Category[]>([])
const recentPosts = ref<Post[]>([])
const loading = ref(false)

/**
 * 加载首页数据
 */
async function loadHomeData() {
  loading.value = true
  try {
    const [postsRes, featuredRes, categoriesRes] = await Promise.all([
      getPosts(1, 10),
      getFeaturedPosts(),
      getCategories(),
    ])

    posts.value = postsRes.data
    recentPosts.value = postsRes.data.slice(0, 5)
    categories.value = categoriesRes

    // 获取推荐文章列表（最多5篇用于轮播）
    if (featuredRes.length > 0) {
      featuredPosts.value = featuredRes.slice(0, 5)
    } else if (postsRes.data.length > 0) {
      featuredPosts.value = postsRes.data.slice(0, 5)
    }
  } catch (error) {
    console.error('加载首页数据失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 选择分类
 * @param slug - 分类 slug
 */
function handleCategorySelect(slug: string) {
  router.push({ path: '/category', query: { slug } })
}

onMounted(() => {
  loadHomeData()
})
</script>

<template>
  <div class="home">
    <AppNavbar />

    <main class="main-container">
      <!-- 顶部区域 -->
      <section class="hero-section">
        <ProfileCard />
        <FeaturedPost
          v-if="featuredPosts.length > 0"
          :posts="featuredPosts"
        />
        <div v-else-if="loading" class="featured-skeleton">
          <el-skeleton :rows="5" animated />
        </div>
      </section>

      <!-- 内容区域 -->
      <section class="content-section">
        <CategoryList
          :categories="categories"
          @select="handleCategorySelect"
        />

        <!-- 文章列表 -->
        <div class="posts-list">
          <PostCard
            v-for="post in posts"
            :key="post.id"
            :post="post"
          />
          <div v-if="loading" class="posts-skeleton">
            <el-skeleton
              v-for="i in 3"
              :key="i"
              :rows="3"
              animated
            />
          </div>
        </div>

        <RecentPosts :posts="recentPosts" />
      </section>
    </main>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
}

.main-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: var(--space-2xl) var(--space-lg);
}

.hero-section {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: var(--space-2xl);
  margin-bottom: var(--space-2xl);
}

.featured-skeleton {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
  box-shadow: var(--shadow-md);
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

@media (max-width: 1200px) {
  .content-section {
    grid-template-columns: 1fr 280px;
  }
}

@media (max-width: 900px) {
  .hero-section {
    grid-template-columns: 1fr;
  }

  .content-section {
    grid-template-columns: 1fr;
  }
}
</style>
