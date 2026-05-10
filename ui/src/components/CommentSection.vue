<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ChatDotRound, User, Link } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getCommentsByPostId, createComment } from '@/api/comments'
import type { Comment } from '@/types'

/**
 * 组件属性
 */
const props = defineProps<{
  postId: string
}>()

/**
 * 响应式数据
 */
const comments = ref<Comment[]>([])
const loading = ref(false)
const submitting = ref(false)
const commentCount = ref(0)

/**
 * 评论表单
 */
const form = ref({
  authorName: '',
  authorEmail: '',
  authorWebsite: '',
  content: ''
})

/**
 * 回复状态
 */
const replyingTo = ref<string | null>(null)
const replyForm = ref({
  authorName: '',
  authorEmail: '',
  authorWebsite: '',
  content: ''
})

/**
 * 加载评论列表
 */
async function loadComments() {
  loading.value = true
  try {
    const res = await getCommentsByPostId(props.postId)
    if (res.success) {
      comments.value = res.data
      commentCount.value = res.count
    }
  } catch (error) {
    console.error('加载评论失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 提交评论
 */
async function submitComment() {
  if (!form.value.authorName.trim() || !form.value.authorEmail.trim() || !form.value.content.trim()) {
    return
  }

  submitting.value = true
  try {
    const res = await createComment({
      postId: props.postId,
      authorName: form.value.authorName.trim(),
      authorEmail: form.value.authorEmail.trim(),
      authorWebsite: form.value.authorWebsite?.trim() || undefined,
      content: form.value.content.trim()
    })

    if (res.success) {
      ElMessage.success('评论已提交，等待审核')
      // 清空表单
      form.value.content = ''
      // 重新加载评论
      await loadComments()
    }
  } catch (error) {
    console.error('提交评论失败:', error)
    ElMessage.error('提交评论失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

/**
 * 提交回复
 */
async function submitReply(parentId: string) {
  if (!replyForm.value.authorName.trim() || !replyForm.value.authorEmail.trim() || !replyForm.value.content.trim()) {
    return
  }

  submitting.value = true
  try {
    const res = await createComment({
      postId: props.postId,
      parentId,
      authorName: replyForm.value.authorName.trim(),
      authorEmail: replyForm.value.authorEmail.trim(),
      authorWebsite: replyForm.value.authorWebsite?.trim() || undefined,
      content: replyForm.value.content.trim()
    })

    if (res.success) {
      ElMessage.success('回复已提交，等待审核')
      // 清空回复表单
      replyForm.value.content = ''
      replyingTo.value = null
      // 重新加载评论
      await loadComments()
    }
  } catch (error) {
    console.error('提交回复失败:', error)
    ElMessage.error('提交回复失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

/**
 * 开始回复
 */
function startReply(commentId: string) {
  replyingTo.value = commentId
  // 复制主表单的作者信息到回复表单
  replyForm.value.authorName = form.value.authorName
  replyForm.value.authorEmail = form.value.authorEmail
  replyForm.value.authorWebsite = form.value.authorWebsite
}

/**
 * 取消回复
 */
function cancelReply() {
  replyingTo.value = null
  replyForm.value.content = ''
}

/**
 * 格式化日期
 * @param date 日期字符串
 * @returns 格式化后的日期
 */
function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  loadComments()
})
</script>

<template>
  <section class="comment-section">
    <h3 class="section-title">
      <el-icon><ChatDotRound /></el-icon>
      评论 ({{ commentCount }})
    </h3>

    <!-- 评论表单 -->
    <div class="comment-form-wrapper">
      <h4>发表评论</h4>
      <el-form label-position="top" class="comment-form">
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="昵称" required>
              <el-input v-model="form.authorName" placeholder="您的昵称" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="邮箱" required>
              <el-input v-model="form.authorEmail" placeholder="您的邮箱" type="email" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="网站">
              <el-input v-model="form.authorWebsite" placeholder="您的网站（可选）" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="评论内容" required>
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="4"
            placeholder="写下您的评论..."
            maxlength="2000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submitComment" :loading="submitting">
            提交评论
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 评论列表 -->
    <div class="comments-list">
      <el-skeleton v-if="loading" :rows="5" animated />

      <template v-else-if="comments.length > 0">
        <div
          v-for="comment in comments"
          :key="comment.id"
          class="comment-item"
        >
          <div class="comment-header">
            <div class="comment-author">
              <el-avatar size="small" :icon="User" />
              <span class="author-name">{{ comment.authorName }}</span>
              <a
                v-if="comment.authorWebsite"
                :href="comment.authorWebsite"
                target="_blank"
                rel="noopener noreferrer"
                class="author-website"
              >
                <el-icon><Link /></el-icon>
              </a>
            </div>
            <span class="comment-time">{{ formatDate(comment.createdAt) }}</span>
          </div>
          <div class="comment-content">{{ comment.content }}</div>
          <div class="comment-actions">
            <button class="action-btn" @click="startReply(comment.id)">
              回复
            </button>
          </div>

          <!-- 回复表单 -->
          <div v-if="replyingTo === comment.id" class="reply-form">
            <el-form label-position="top" size="small">
              <el-row :gutter="12">
                <el-col :span="8">
                  <el-form-item label="昵称" required>
                    <el-input v-model="replyForm.authorName" placeholder="您的昵称" />
                  </el-form-item>
                </el-col>
                <el-col :span="8">
                  <el-form-item label="邮箱" required>
                    <el-input v-model="replyForm.authorEmail" placeholder="您的邮箱" type="email" />
                  </el-form-item>
                </el-col>
                <el-col :span="8">
                  <el-form-item label="网站">
                    <el-input v-model="replyForm.authorWebsite" placeholder="您的网站（可选）" />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-form-item label="回复内容" required>
                <el-input
                  v-model="replyForm.content"
                  type="textarea"
                  :rows="3"
                  placeholder="写下您的回复..."
                />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" size="small" @click="submitReply(comment.id)" :loading="submitting">
                  提交回复
                </el-button>
                <el-button size="small" @click="cancelReply">
                  取消
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 子评论 -->
          <div v-if="comment.replies && comment.replies.length > 0" class="replies">
            <div
              v-for="reply in comment.replies"
              :key="reply.id"
              class="comment-item reply-item"
            >
              <div class="comment-header">
                <div class="comment-author">
                  <el-avatar size="small" :icon="User" />
                  <span class="author-name">{{ reply.authorName }}</span>
                </div>
                <span class="comment-time">{{ formatDate(reply.createdAt) }}</span>
              </div>
              <div class="comment-content">{{ reply.content }}</div>
            </div>
          </div>
        </div>
      </template>

      <el-empty v-else description="暂无评论，来发表第一条评论吧" />
    </div>
  </section>
</template>

<style scoped>
.comment-section {
  margin-top: var(--space-2xl);
  padding-top: var(--space-2xl);
  border-top: 1px solid var(--border-color);
}

.section-title {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: var(--space-xl);
  color: var(--text-primary);
}

.comment-form-wrapper {
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.comment-form-wrapper h4 {
  margin-bottom: var(--space-md);
  color: var(--text-primary);
}

.comment-form :deep(.el-form-item__label) {
  padding-bottom: var(--space-xs);
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.comment-item {
  padding: var(--space-lg);
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.reply-item {
  margin-left: 48px;
  margin-top: var(--space-md);
  background: var(--bg-secondary);
}

.comment-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-sm);
}

.comment-author {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.author-name {
  font-weight: 600;
  color: var(--text-primary);
}

.author-website {
  color: var(--primary-color);
  font-size: 0.875rem;
}

.comment-time {
  font-size: 0.875rem;
  color: var(--text-secondary);
}

.comment-content {
  color: var(--text-primary);
  line-height: 1.6;
  margin-bottom: var(--space-sm);
  white-space: pre-wrap;
}

.comment-actions {
  display: flex;
  gap: var(--space-md);
}

.action-btn {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 0.875rem;
  cursor: pointer;
  padding: 0;
  transition: color var(--transition-fast);
}

.action-btn:hover {
  color: var(--primary-color);
}

.reply-form {
  margin-top: var(--space-md);
  padding: var(--space-md);
  background: var(--bg-secondary);
  border-radius: var(--radius-md);
}

.replies {
  margin-top: var(--space-md);
}
</style>
