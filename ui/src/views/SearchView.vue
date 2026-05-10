<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppNavbar from '@/components/AppNavbar.vue'
import PostCard from '@/components/PostCard.vue'
import { searchPosts } from '@/api/search'
import { useSearchSEO } from '@/composables/useSEO'
import type { Post } from '@/types'

const route = useRoute()
const router = useRouter()

const posts = ref<Post[]>([])
const loading = ref(false)
const searchQuery = ref('')
const total = ref(0)
const currentPage = ref(1)
const pageSize = 10

// 设置搜索页 SEO
useSearchSEO(computed(() => searchQuery.value))

/**
 * 执行搜索
 */
async function performSearch() {
  if (!searchQuery.value.trim()) return

  loading.value = true
  try {
    const result = await searchPosts(searchQuery.value.trim(), currentPage.value, pageSize)
    posts.value = result.data
    total.value = result.total
  } catch (error) {
    console.error('搜索失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 处理搜索提交
 */
function handleSearch() {
  currentPage.value = 1
  router.push({ path: '/search', query: { q: searchQuery.value } })
  performSearch()
}

/**
 * 处理页码变化
 */
function handlePageChange(page: number) {
  currentPage.value = page
  performSearch()
}

// 监听路由变化
watch(() => route.query.q, (newQuery) => {
  if (newQuery) {
    searchQuery.value = String(newQuery)
    performSearch()
  }
})

onMounted(() => {
  const query = route.query.q
  if (query) {
    searchQuery.value = String(query)
    performSearch()
  }
})
</script>

<template>
  <div class="search">
    <AppNavbar />

    <main class="main-container">
      <!-- 搜索头部 -->
      <header class="search-header">
        <h1 class="search-title">搜索结果</h1>
        <div class="search-box">
          <el-input
            v-model="searchQuery"
            placeholder="输入关键词搜索文章..."
            size="large"
            clearable
            @keyup.enter="handleSearch"
          >
            <template #append>
              <el-button type="primary" @click="handleSearch">
                <el-icon><Search /></el-icon>
              </el-button>
            </template>
          </el-input>
        </div>
        <p v-if="searchQuery" class="search-result-info">
          "{{ searchQuery }}" 的搜索结果 (共 {{ total }} 条)
        </p>
      </header>

      <!-- 搜索结果 -->
      <section class="search-results">
        <div v-if="loading" class="loading-container">
          <el-skeleton v-for="i in 3" :key="i" :rows="3" animated />
        </div>

        <template v-else>
          <PostCard
            v-for="post in posts"
            :key="post.id"
            :post="post"
          />

          <el-empty
            v-if="posts.length === 0 && searchQuery"
            description="未找到相关文章"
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
        </template>
      </section>
    </main>
  </div>
</template>

<style scoped>
.search {
  min-height: 100vh;
}

.main-container {
  max-width: 900px;
  margin: 0 auto;
  padding: var(--space-2xl) var(--space-lg);
}

.search-header {
  text-align: center;
  margin-bottom: var(--space-2xl);
}

.search-title {
  font-size: 2rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: var(--space-lg);
}

.search-box {
  max-width: 600px;
  margin: 0 auto var(--space-lg);
}

.search-result-info {
  color: var(--text-secondary);
  font-size: 0.95rem;
}

.search-results {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.loading-container {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
}

.loading-container :deep(.el-skeleton) {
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

@media (max-width: 768px) {
  .search-title {
    font-size: 1.5rem;
  }
}
</style>
