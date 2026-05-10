<script setup lang="ts">
import { ref } from 'vue'
import { useShare, generateQRCode, type ShareData } from '@/composables/useShare'
import {
  Share,
  Link,
  ChatDotRound,
  Postcard,
  Close
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

interface Props {
  title: string
  text?: string
  url?: string
}

const props = withDefaults(defineProps<Props>(), {
  text: '',
  url: () => window.location.href
})

const { isSupported, share, copyLink, shareTo } = useShare()
const dialogVisible = ref(false)
const qrCodeUrl = ref('')

const shareData: ShareData = {
  title: props.title,
  text: props.text,
  url: props.url
}

async function handleShare() {
  if (isSupported.value) {
    const success = await share(shareData)
    if (success) {
      ElMessage.success('分享成功')
    }
  } else {
    dialogVisible.value = true
    qrCodeUrl.value = generateQRCode(props.url, 200)
  }
}

async function handleCopyLink() {
  const success = await copyLink(props.url)
  if (success) {
    ElMessage.success('链接已复制到剪贴板')
  } else {
    ElMessage.error('复制失败')
  }
}

function handleShareTo(platform: 'twitter' | 'facebook' | 'linkedin' | 'weibo' | 'qq') {
  shareTo(platform, shareData)
}
</script>

<template>
  <div class="share-button">
    <el-button
      type="primary"
      :icon="Share"
      @click="handleShare"
    >
      分享
    </el-button>

    <!-- 分享对话框 -->
    <el-dialog
      v-model="dialogVisible"
      title="分享文章"
      width="400px"
      align-center
    >
      <div class="share-content">
        <!-- 链接复制 -->
        <div class="share-section">
          <h4>复制链接</h4>
          <div class="share-link">
            <el-input
              :model-value="url"
              readonly
              class="link-input"
            >
              <template #append>
                <el-button :icon="Link" @click="handleCopyLink">
                  复制
                </el-button>
              </template>
            </el-input>
          </div>
        </div>

        <!-- 二维码 -->
        <div class="share-section">
          <h4>扫描二维码</h4>
          <div class="qr-code">
            <img :src="qrCodeUrl" alt="分享二维码" />
          </div>
        </div>

        <!-- 社交平台 -->
        <div class="share-section">
          <h4>分享到</h4>
          <div class="share-platforms">
            <el-tooltip content="Twitter" placement="top">
              <el-button
                circle
                class="platform-btn twitter"
                @click="handleShareTo('twitter')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18">
                  <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </el-button>
            </el-tooltip>

            <el-tooltip content="微博" placement="top">
              <el-button
                circle
                class="platform-btn weibo"
                @click="handleShareTo('weibo')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18">
                  <path fill="currentColor" d="M10.098 20.323c-3.977.391-7.414-1.406-7.672-4.02-.259-2.609 2.759-5.047 6.74-5.441 3.979-.394 7.413 1.404 7.671 4.018.259 2.6-2.759 5.049-6.739 5.443zM9.05 17.219c-.384.616-1.208.884-1.829.602-.612-.279-.793-.991-.406-1.593.379-.595 1.176-.861 1.793-.601.622.263.82.972.442 1.592zm1.27-1.627c-.141.237-.449.353-.689.253-.236-.09-.313-.361-.177-.586.138-.227.436-.346.672-.24.239.09.315.36.194.573zm.176-2.719c-1.893-.493-4.033.45-4.857 2.118-.836 1.704-.026 3.591 1.886 4.21 1.983.64 4.318-.341 5.132-2.179.8-1.793-.201-3.642-2.161-4.149zm7.563-1.224c-.346-.105-.579-.18-.401-.649.386-1.02.425-1.899.003-2.525-.789-1.168-2.947-1.108-5.388-.031 0 0-.772.338-.575-.274.381-1.206.324-2.213-.27-2.8-1.348-1.33-4.937.047-8.014 3.079C1.116 10.641 0 12.792 0 14.667c0 3.589 4.613 5.773 9.127 5.773 5.916 0 9.856-3.44 9.856-6.175 0-1.649-1.389-2.583-2.894-2.816zm1.004-4.598c-.521-.629-1.296-.978-2.18-.978-.201 0-.402.019-.599.057l-.134.027c-.134.027-.22.155-.193.289s.155.22.289.193l.134-.027c.159-.031.32-.047.48-.047.674 0 1.287.269 1.727.756.44.488.648 1.137.584 1.827-.006.068.044.129.112.135.068.006.129-.044.135-.112.074-.795-.162-1.559-.655-2.123zm2.021-2.107c-.907-1.096-2.258-1.704-3.803-1.704-.351 0-.701.033-1.043.098-.134.026-.22.154-.193.288.026.134.154.22.288.193.299-.058.604-.088.91-.088 1.337 0 2.513.532 3.309 1.497.796.966 1.146 2.251.985 3.62-.009.068.04.13.108.139.068.009.13-.04.139-.108.177-1.515-.211-2.956-1.1-4.035h.4z"/>
                </svg>
              </el-button>
            </el-tooltip>

            <el-tooltip content="QQ" placement="top">
              <el-button
                circle
                class="platform-btn qq"
                @click="handleShareTo('qq')"
              >
                <svg viewBox="0 0 24 24" width="18" height="18">
                  <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.5 14.5h-7c-.83 0-1.5-.67-1.5-1.5v-2c0-.83.67-1.5 1.5-1.5h7c.83 0 1.5.67 1.5 1.5v2c0 .83-.67 1.5-1.5 1.5zm-3.5-8c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"/>
                </svg>
              </el-button>
            </el-tooltip>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped>
.share-button {
  display: inline-block;
}

.share-content {
  padding: 0 10px;
}

.share-section {
  margin-bottom: 24px;
}

.share-section:last-child {
  margin-bottom: 0;
}

.share-section h4 {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--el-text-color-secondary, #909399);
  margin: 0 0 12px 0;
}

.share-link {
  display: flex;
  gap: 8px;
}

.link-input :deep(.el-input__wrapper) {
  background-color: var(--el-fill-color-light, #f5f7fa);
}

.qr-code {
  display: flex;
  justify-content: center;
  padding: 16px;
  background: var(--el-fill-color-light, #f5f7fa);
  border-radius: 8px;
}

.qr-code img {
  width: 160px;
  height: 160px;
  border-radius: 4px;
}

.share-platforms {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.platform-btn {
  width: 44px;
  height: 44px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.platform-btn.twitter {
  color: #000;
  border-color: #000;
}

.platform-btn.twitter:hover {
  background: #000;
  color: #fff;
}

.platform-btn.weibo {
  color: #e6162d;
  border-color: #e6162d;
}

.platform-btn.weibo:hover {
  background: #e6162d;
  color: #fff;
}

.platform-btn.qq {
  color: #12b7f5;
  border-color: #12b7f5;
}

.platform-btn.qq:hover {
  background: #12b7f5;
  color: #fff;
}
</style>
