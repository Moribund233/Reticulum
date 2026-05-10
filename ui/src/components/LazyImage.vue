<script setup lang="ts">
import { ref, computed } from 'vue'
import { useLazyImage } from '@/composables/useLazyImage'
import { Picture } from '@element-plus/icons-vue'

interface Props {
  src: string
  alt?: string
  width?: number | string
  height?: number | string
  placeholder?: string
  errorImage?: string
  objectFit?: 'fill' | 'contain' | 'cover' | 'none' | 'scale-down'
  rootMargin?: string
  threshold?: number
}

const props = withDefaults(defineProps<Props>(), {
  alt: '',
  objectFit: 'cover',
  rootMargin: '50px 0px',
  threshold: 0.01
})

const imageRef = ref<HTMLImageElement | null>(null)

const { isLoaded, isLoading, currentSrc, error } = useLazyImage(
  imageRef,
  props.src,
  {
    rootMargin: props.rootMargin,
    threshold: props.threshold
  }
)

const containerStyle = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}))

const imageStyle = computed(() => ({
  objectFit: props.objectFit,
  opacity: isLoaded.value ? 1 : 0,
  transition: 'opacity 0.3s ease'
}))

// 显示占位图或错误图
const displaySrc = computed(() => {
  if (error.value && props.errorImage) {
    return props.errorImage
  }
  return currentSrc.value || props.placeholder || ''
})
</script>

<template>
  <div
    class="lazy-image-container"
    :style="containerStyle"
  >
    <!-- 加载占位 -->
    <div
      v-if="isLoading && !displaySrc"
      class="lazy-image-placeholder"
    >
      <el-icon :size="32" class="placeholder-icon">
        <Picture />
      </el-icon>
    </div>

    <!-- 错误状态 -->
    <div
      v-else-if="error && !displaySrc"
      class="lazy-image-error"
    >
      <el-icon :size="24">
        <Picture />
      </el-icon>
      <span class="error-text">加载失败</span>
    </div>

    <!-- 图片 -->
    <img
      ref="imageRef"
      :src="displaySrc"
      :alt="alt"
      :style="imageStyle"
      class="lazy-image"
      loading="lazy"
    />
  </div>
</template>

<style scoped>
.lazy-image-container {
  position: relative;
  overflow: hidden;
  background-color: var(--el-fill-color-light, #f5f7fa);
  border-radius: 4px;
}

.lazy-image {
  width: 100%;
  height: 100%;
  display: block;
}

.lazy-image-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(
    90deg,
    var(--el-fill-color-light, #f5f7fa) 25%,
    var(--el-fill-color, #f0f2f5) 50%,
    var(--el-fill-color-light, #f5f7fa) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.placeholder-icon {
  color: var(--el-text-color-secondary, #909399);
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.lazy-image-error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary, #909399);
  gap: 8px;
}

.error-text {
  font-size: 12px;
}
</style>
