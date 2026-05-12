<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ArrowRight, ArrowLeft } from '@element-plus/icons-vue'
import type { Post } from '@/types'

interface Props {
  /** 文章列表 */
  posts: Post[]
  /** 自动播放间隔（毫秒） */
  autoplayInterval?: number
}

const props = withDefaults(defineProps<Props>(), {
  autoplayInterval: 5000,
})

/** 当前显示的索引 */
const currentIndex = ref(0)

/** 是否正在自动播放 */
const isAutoplay = ref(true)

/** 自动播放定时器 */
let autoplayTimer: number | null = null

/** 当前显示的文章 */
const currentPost = computed(() => {
  return props.posts[currentIndex.value] || null
})

/** 是否有多个文章 */
const hasMultiplePosts = computed(() => props.posts.length > 1)

/**
 * 格式化日期
 * @param date - 日期字符串
 * @returns 格式化后的日期
 */
function formatDate(date: string | undefined): string {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * 切换到指定索引
 * @param index - 目标索引
 */
function goToSlide(index: number) {
  if (index < 0) {
    currentIndex.value = props.posts.length - 1
  } else if (index >= props.posts.length) {
    currentIndex.value = 0
  } else {
    currentIndex.value = index
  }
}

/**
 * 下一张
 */
function nextSlide() {
  goToSlide(currentIndex.value + 1)
}

/**
 * 上一张
 */
function prevSlide() {
  goToSlide(currentIndex.value - 1)
}

/**
 * 开始自动播放
 */
function startAutoplay() {
  if (!isAutoplay.value || !hasMultiplePosts.value) return
  stopAutoplay()
  autoplayTimer = window.setInterval(() => {
    nextSlide()
  }, props.autoplayInterval)
}

/**
 * 停止自动播放
 */
function stopAutoplay() {
  if (autoplayTimer) {
    clearInterval(autoplayTimer)
    autoplayTimer = null
  }
}

/**
 * 鼠标进入时暂停
 */
function handleMouseEnter() {
  stopAutoplay()
}

/**
 * 鼠标离开时恢复
 */
function handleMouseLeave() {
  startAutoplay()
}

onMounted(() => {
  startAutoplay()
})

onUnmounted(() => {
  stopAutoplay()
})
</script>

<template>
  <div
    v-if="currentPost"
    class="featured-post-carousel"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <article class="featured-post animate-in">
      <img
        :src="currentPost.coverImage || 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=800&h=600&fit=crop'"
        :alt="currentPost.title"
        class="featured-post-image"
      >
      <div class="featured-post-content">
        <div class="post-date">{{ formatDate(currentPost.publishedAt) }}</div>
        <h2 class="featured-post-title">{{ currentPost.title }}</h2>
        <p class="featured-post-excerpt">{{ currentPost.excerpt }}</p>
        <router-link :to="`/post/${currentPost.slug}`" class="btn-primary">
          阅读更多
          <el-icon><ArrowRight /></el-icon>
        </router-link>
      </div>
    </article>

    <!-- 轮播控制按钮 -->
    <template v-if="hasMultiplePosts">
      <!-- 左右箭头 -->
      <button class="carousel-btn carousel-btn-prev" @click="prevSlide">
        <el-icon><ArrowLeft /></el-icon>
      </button>
      <button class="carousel-btn carousel-btn-next" @click="nextSlide">
        <el-icon><ArrowRight /></el-icon>
      </button>

      <!-- 指示器 -->
      <div class="carousel-indicators">
        <button
          v-for="(_, index) in posts"
          :key="index"
          :class="['carousel-indicator', { active: currentIndex === index }]"
          @click="goToSlide(index)"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.featured-post-carousel {
  position: relative;
}

.featured-post {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  display: flex;
  transition: transform var(--transition-normal), box-shadow var(--transition-normal);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.featured-post:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}

.featured-post-image {
  width: 55%;
  min-height: 320px;
  object-fit: cover;
}

.featured-post-content {
  padding: var(--space-2xl);
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
}

.post-date {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-bottom: var(--space-sm);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.post-date::before {
  content: '';
  width: 4px;
  height: 4px;
  background: var(--primary-color);
  border-radius: 50%;
}

.featured-post-title {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.4;
  margin-bottom: var(--space-md);
  color: var(--text-primary);
}

.featured-post-excerpt {
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.7;
  margin-bottom: var(--space-lg);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-xl);
  background: var(--primary-color);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  text-decoration: none;
  width: fit-content;
  transition: all var(--transition-fast);
}

.btn-primary:hover {
  background: var(--primary-hover);
  transform: translateX(4px);
}

/* 轮播控制按钮 */
.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-primary);
  transition: all var(--transition-fast);
  z-index: 10;
  opacity: 0;
  visibility: hidden;
}

.featured-post-carousel:hover .carousel-btn {
  opacity: 1;
  visibility: visible;
}

.carousel-btn:hover {
  background: var(--bg-tertiary);
  transform: translateY(-50%) scale(1.1);
}

.carousel-btn-prev {
  left: var(--space-md);
}

.carousel-btn-next {
  right: var(--space-md);
}

/* 指示器 */
.carousel-indicators {
  position: absolute;
  bottom: var(--space-md);
  left: 55%;
  transform: translateX(-50%);
  display: flex;
  gap: var(--space-sm);
  z-index: 10;
}

.carousel-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-muted);
  opacity: 0.4;
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.carousel-indicator.active {
  background: var(--primary-color);
  opacity: 1;
  width: 24px;
  border-radius: 4px;
}

.carousel-indicator:hover {
  opacity: 0.7;
}

.carousel-indicator.active:hover {
  background: var(--primary-color);
  opacity: 1;
}

@media (max-width: 900px) {
  .featured-post {
    flex-direction: column;
  }

  .featured-post-image {
    width: 100%;
    min-height: 200px;
  }

  .carousel-btn {
    width: 32px;
    height: 32px;
  }

  .carousel-btn-prev {
    left: var(--space-sm);
  }

  .carousel-btn-next {
    right: var(--space-sm);
  }

  .carousel-indicators {
    left: 50%;
    bottom: var(--space-sm);
  }
}
</style>
