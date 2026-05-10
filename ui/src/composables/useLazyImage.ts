import { ref, onMounted, onUnmounted, type Ref } from 'vue'

/**
 * 图片懒加载组合式函数
 * @param imageRef - 图片元素的 ref
 * @param src - 图片真实地址
 * @param options - IntersectionObserver 选项
 * @returns 加载状态和当前图片地址
 */
export function useLazyImage(
  imageRef: Ref<HTMLImageElement | null>,
  src: string,
  options: IntersectionObserverInit = {}
) {
  const isLoaded = ref(false)
  const isLoading = ref(false)
  const currentSrc = ref('')
  const error = ref<Error | null>(null)

  let observer: IntersectionObserver | null = null

  const defaultOptions: IntersectionObserverInit = {
    root: null,
    rootMargin: '50px 0px', // 提前 50px 开始加载
    threshold: 0.01,
    ...options
  }

  const loadImage = async () => {
    if (isLoading.value || isLoaded.value) return

    isLoading.value = true
    error.value = null

    try {
      // 创建图片预加载
      const img = new Image()
      img.src = src

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`))
      })

      currentSrc.value = src
      isLoaded.value = true
    } catch (e) {
      error.value = e as Error
      console.error('Image load error:', e)
    } finally {
      isLoading.value = false
    }
  }

  onMounted(() => {
    if (!imageRef.value) return

    // 如果浏览器支持 IntersectionObserver
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            loadImage()
            // 加载后停止观察
            if (observer && imageRef.value) {
              observer.unobserve(imageRef.value)
            }
          }
        })
      }, defaultOptions)

      observer.observe(imageRef.value)
    } else {
      // 不支持 IntersectionObserver，直接加载
      loadImage()
    }
  })

  onUnmounted(() => {
    if (observer && imageRef.value) {
      observer.unobserve(imageRef.value)
      observer.disconnect()
    }
  })

  return {
    isLoaded,
    isLoading,
    currentSrc,
    error,
    loadImage
  }
}

/**
 * 背景图片懒加载
 * @param elementRef - 元素 ref
 * @param src - 背景图片地址
 * @param options - IntersectionObserver 选项
 */
export function useLazyBackground(
  elementRef: Ref<HTMLElement | null>,
  src: string,
  options: IntersectionObserverInit = {}
) {
  const isLoaded = ref(false)
  const isLoading = ref(false)
  const error = ref<Error | null>(null)

  let observer: IntersectionObserver | null = null

  const defaultOptions: IntersectionObserverInit = {
    root: null,
    rootMargin: '50px 0px',
    threshold: 0.01,
    ...options
  }

  const loadBackground = async () => {
    if (isLoading.value || isLoaded.value) return

    isLoading.value = true
    error.value = null

    try {
      const img = new Image()
      img.src = src

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error(`Failed to load background: ${src}`))
      })

      if (elementRef.value) {
        elementRef.value.style.backgroundImage = `url(${src})`
      }
      isLoaded.value = true
    } catch (e) {
      error.value = e as Error
    } finally {
      isLoading.value = false
    }
  }

  onMounted(() => {
    if (!elementRef.value) return

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            loadBackground()
            if (observer && elementRef.value) {
              observer.unobserve(elementRef.value)
            }
          }
        })
      }, defaultOptions)

      observer.observe(elementRef.value)
    } else {
      loadBackground()
    }
  })

  onUnmounted(() => {
    if (observer && elementRef.value) {
      observer.unobserve(elementRef.value)
      observer.disconnect()
    }
  })

  return {
    isLoaded,
    isLoading,
    error,
    loadBackground
  }
}
