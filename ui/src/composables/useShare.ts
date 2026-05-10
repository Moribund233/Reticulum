import { ref } from 'vue'

/**
 * 分享数据接口
 */
export interface ShareData {
  title: string
  text?: string
  url: string
}

/**
 * 分享功能组合式函数
 * @returns 分享相关状态和方法
 */
export function useShare() {
  const isSupported = ref(false)
  const isSharing = ref(false)
  const error = ref<Error | null>(null)

  // 检查是否支持 Web Share API
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    isSupported.value = true
  }

  /**
   * 使用 Web Share API 分享
   */
  const share = async (data: ShareData): Promise<boolean> => {
    if (!isSupported.value) {
      error.value = new Error('Web Share API is not supported')
      return false
    }

    isSharing.value = true
    error.value = null

    try {
      await navigator.share({
        title: data.title,
        text: data.text || '',
        url: data.url
      })
      return true
    } catch (e) {
      // 用户取消分享不算错误
      if (e instanceof Error && e.name === 'AbortError') {
        return false
      }
      error.value = e as Error
      console.error('Share failed:', e)
      return false
    } finally {
      isSharing.value = false
    }
  }

  /**
   * 复制链接到剪贴板
   */
  const copyLink = async (url: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(url)
      return true
    } catch (e) {
      // 降级方案
      try {
        const textarea = document.createElement('textarea')
        textarea.value = url
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        const success = document.execCommand('copy')
        document.body.removeChild(textarea)
        return success
      } catch (fallbackError) {
        error.value = fallbackError as Error
        return false
      }
    }
  }

  /**
   * 分享到特定平台
   */
  const shareTo = (platform: 'twitter' | 'facebook' | 'linkedin' | 'weibo' | 'qq', data: ShareData): void => {
    const urls: Record<string, string> = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(data.title)}&url=${encodeURIComponent(data.url)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(data.url)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(data.url)}`,
      weibo: `http://service.weibo.com/share/share.php?title=${encodeURIComponent(data.title)}&url=${encodeURIComponent(data.url)}`,
      qq: `http://connect.qq.com/widget/shareqq/index.html?title=${encodeURIComponent(data.title)}&url=${encodeURIComponent(data.url)}`
    }

    const shareUrl = urls[platform]
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400,scrollbars=yes')
    }
  }

  /**
   * 生成文章分享数据
   */
  const createPostShareData = (post: {
    title: string
    excerpt?: string
    slug: string
  }): ShareData => {
    const url = `${window.location.origin}/post/${post.slug}`
    return {
      title: post.title,
      text: post.excerpt || `阅读文章：${post.title}`,
      url
    }
  }

  return {
    isSupported,
    isSharing,
    error,
    share,
    copyLink,
    shareTo,
    createPostShareData
  }
}

/**
 * 生成二维码（使用 QRCode.js 或 API）
 * @param url - 要生成二维码的链接
 * @param size - 二维码尺寸
 * @returns 二维码图片 URL
 */
export function generateQRCode(url: string, size = 200): string {
  // 使用 Google Chart API 生成二维码
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(url)}`
}
