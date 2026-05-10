<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAdminPost, createAdminPost, updateAdminPost, getMetadata } from '@/api/admin'
import { uploadImage } from '@/api/admin'
import markdownit from 'markdown-it'
import type MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import {
  Upload, Picture, Check,
  ArrowLeft, EditPen, View, FolderChecked
} from '@element-plus/icons-vue'
import type { Category, Tag } from '@/types'
import type { UploadRawFile } from 'element-plus'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const isEdit = computed(() => !!route.params.id)

const md: MarkdownIt = markdownit({
  html: false,
  linkify: true,
  highlight(str: string, lang: string): string {
    if (lang && hljs.getLanguage(lang)) {
      try {
        const result = hljs.highlight(str, { language: lang, ignoreIllegals: true })
        return `<pre class="hljs"><code class="language-${lang}">${result.value}</code></pre>`
      } catch { /* ignore */ }
    }
    return `<pre class="hljs"><code>${md.utils.escapeHtml(str)}</code></pre>`
  }
})

const form = ref({
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  categoryId: '',
  tagIds: [] as string[],
  status: 'draft' as 'draft' | 'published',
})

const categories = ref<Category[]>([])
const tags = ref<Tag[]>([])
const loading = ref(false)
const saving = ref(false)
const previewMode = ref<'edit' | 'preview' | 'split'>('split')

// 草稿自动保存
const autoSaveStatus = ref<'idle' | 'saving' | 'saved'>('idle')
const lastSavedAt = ref<Date | null>(null)
const DRAFT_KEY = computed(() => `post_draft_${isEdit.value ? route.params.id : 'new'}`)
let autoSaveInterval: number | null = null

// 图片上传
const uploadingImage = ref(false)
const coverUploading = ref(false)

const previewHtml = computed(() => {
  return form.value.content ? md.render(form.value.content) : '<p style="color: var(--text-muted);">开始编写内容...</p>'
})

const categoryOptions = computed(() => {
  return categories.value.map(c => ({ label: c.name, value: c.id }))
})

const slugAutoGen = ref(true)

function generateSlug(title: string) {
  if (!slugAutoGen.value) return
  form.value.slug = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

watch(() => form.value.title, (val) => {
  if (slugAutoGen.value && !isEdit.value) {
    generateSlug(val)
  }
})

async function loadData() {
  loading.value = true
  try {
    const meta = await getMetadata()
    categories.value = meta.data?.categories || []
    tags.value = meta.data?.tags || []

    if (isEdit.value) {
      const postRes = await getAdminPost(route.params.id as string)
      const post = postRes.data
      if (post) {
        form.value.title = post.title || ''
        form.value.slug = post.slug || ''
        form.value.excerpt = post.excerpt || ''
        form.value.content = post.content || ''
        form.value.coverImage = post.coverImage || ''
        form.value.categoryId = post.categoryId || ''
        form.value.tagIds = post.tags?.map((t) => t.id) || []
        slugAutoGen.value = false
      }
    }
  } catch (e) {
    console.error('加载数据失败:', e)
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

async function handleSave(status?: string) {
  if (!form.value.title || !form.value.slug || !form.value.content) {
    ElMessage.warning('请填写标题、标识和内容')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form.value,
      status: status || form.value.status,
    }

    if (isEdit.value) {
      await updateAdminPost(route.params.id as string, payload)
      ElMessage.success('文章已更新')
      clearDraft()
    } else {
      await createAdminPost(payload)
      ElMessage.success('文章已创建')
      clearDraft()
      router.push('/admin/posts')
    }
  } catch (e) {
    console.error('保存失败:', e)
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

function handlePublish() {
  handleSave('published')
}

function insertTag(tagId: string) {
  if (!form.value.tagIds.includes(tagId)) {
    form.value.tagIds.push(tagId)
  }
}

function removeTag(tagId: string) {
  form.value.tagIds = form.value.tagIds.filter(id => id !== tagId)
}

function getTagName(tagId: string) {
  return tags.value.find(t => t.id === tagId)?.name || tagId
}

function saveDraft() {
  const draft = {
    ...form.value,
    savedAt: new Date().toISOString()
  }
  localStorage.setItem(DRAFT_KEY.value, JSON.stringify(draft))
  lastSavedAt.value = new Date()
  autoSaveStatus.value = 'saved'
  setTimeout(() => {
    if (autoSaveStatus.value === 'saved') {
      autoSaveStatus.value = 'idle'
    }
  }, 2000)
}

function loadDraft() {
  const draftJson = localStorage.getItem(DRAFT_KEY.value)
  if (draftJson) {
    try {
      const draft = JSON.parse(draftJson)
      form.value.title = draft.title || ''
      form.value.slug = draft.slug || ''
      form.value.excerpt = draft.excerpt || ''
      form.value.content = draft.content || ''
      form.value.coverImage = draft.coverImage || ''
      form.value.categoryId = draft.categoryId || ''
      form.value.tagIds = draft.tagIds || []
      lastSavedAt.value = draft.savedAt ? new Date(draft.savedAt) : null
      ElMessage.info('已恢复未保存的草稿')
    } catch (e) {
      console.error('加载草稿失败:', e)
    }
  }
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY.value)
  lastSavedAt.value = null
}

function startAutoSave() {
  autoSaveInterval = window.setInterval(() => {
    if (form.value.title || form.value.content) {
      autoSaveStatus.value = 'saving'
      saveDraft()
    }
  }, 30000)
}

function handleManualSaveDraft() {
  autoSaveStatus.value = 'saving'
  saveDraft()
  ElMessage.success('草稿已保存')
}

async function handleContentImageUpload(file: UploadRawFile) {
  if (!file.type.startsWith('image/')) {
    ElMessage.error('请上传图片文件')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过 5MB')
    return
  }

  uploadingImage.value = true
  try {
    const postId = isEdit.value ? (route.params.id as string) : undefined
    const res = await uploadImage(file, postId)
    if (res.success) {
      const imageMarkdown = `\n![${file.name}](${res.data.url})\n`
      form.value.content += imageMarkdown
      ElMessage.success('图片插入成功')
    } else {
      ElMessage.error(res.error || '上传失败')
    }
  } catch (error) {
    console.error('上传图片失败:', error)
    ElMessage.error('上传图片失败')
  } finally {
    uploadingImage.value = false
  }
}

async function handleCoverImageUpload(file: UploadRawFile) {
  if (!file.type.startsWith('image/')) {
    ElMessage.error('请上传图片文件')
    return false
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过 5MB')
    return false
  }

  coverUploading.value = true
  try {
    const postId = isEdit.value ? (route.params.id as string) : undefined
    const res = await uploadImage(file, postId)
    if (res.success) {
      form.value.coverImage = res.data.url
      ElMessage.success('封面图片上传成功')
    } else {
      ElMessage.error(res.error || '上传失败')
    }
  } catch (error) {
    console.error('上传封面失败:', error)
    ElMessage.error('上传封面失败')
  } finally {
    coverUploading.value = false
  }
  return false
}

const lastSavedText = computed(() => {
  if (!lastSavedAt.value) return ''
  const now = new Date()
  const diff = now.getTime() - lastSavedAt.value.getTime()
  if (diff < 60000) return '刚刚保存'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前保存`
  return lastSavedAt.value.toLocaleTimeString('zh-CN')
})

function goBack() {
  router.push('/admin/posts')
}

onMounted(() => {
  loadData().then(() => {
    if (!isEdit.value) {
      loadDraft()
    }
    startAutoSave()
  })
})

onUnmounted(() => {
  if (autoSaveInterval) {
    clearInterval(autoSaveInterval)
  }
  if (!isEdit.value && (form.value.title || form.value.content)) {
    saveDraft()
  }
})
</script>

<template>
  <div class="post-edit" v-loading="loading">
    <!-- 页面标题 -->
    <header class="page-header">
      <div class="header-left">
        <button class="btn-icon" @click="goBack">
          <el-icon :size="20"><ArrowLeft /></el-icon>
        </button>
        <div class="title-group">
          <h1 class="page-title">{{ isEdit ? '编辑文章' : '写文章' }}</h1>
          <div class="save-status">
            <span v-if="autoSaveStatus === 'saving'" class="status-saving">
              <span class="spinner" />
              保存中...
            </span>
            <span v-else-if="autoSaveStatus === 'saved'" class="status-saved">
              <el-icon :size="14"><Check /></el-icon>
              已保存
            </span>
            <span v-else-if="lastSavedText" class="status-time">
              {{ lastSavedText }}
            </span>
          </div>
        </div>
      </div>
      <div class="header-actions">
        <button class="btn-secondary" @click="handleManualSaveDraft" :disabled="saving">
          <el-icon :size="18"><FolderChecked /></el-icon>
          保存草稿
        </button>
        <button class="btn-primary" @click="handlePublish" :disabled="saving">
          <el-icon :size="18"><Check /></el-icon>
          {{ isEdit ? '更新发布' : '发布' }}
        </button>
      </div>
    </header>

    <div class="edit-layout">
      <!-- 左侧编辑器 -->
      <div class="edit-main">
        <div class="editor-card">
          <!-- 标题输入 -->
          <div class="form-group">
            <label class="form-label">文章标题</label>
            <input
              v-model="form.title"
              type="text"
              placeholder="输入文章标题"
              class="title-input"
            >
          </div>

          <!-- URL 标识 -->
          <div class="form-group">
            <label class="form-label">URL 标识</label>
            <div class="slug-input-wrapper">
              <span class="slug-prefix">/post/</span>
              <input
                v-model="form.slug"
                type="text"
                placeholder="url-slug"
                class="slug-input"
                :disabled="slugAutoGen && !isEdit"
              >
            </div>
          </div>

          <!-- 摘要 -->
          <div class="form-group">
            <label class="form-label">文章摘要</label>
            <textarea
              v-model="form.excerpt"
              rows="3"
              placeholder="文章摘要（选填），用于列表展示和 SEO"
              class="excerpt-input"
              maxlength="300"
            />
            <div class="char-count">{{ form.excerpt.length }}/300</div>
          </div>

          <!-- Markdown 编辑器 -->
          <div class="form-group editor-group">
            <div class="editor-header">
              <label class="form-label">文章内容</label>
              <div class="editor-modes">
                <button
                  class="mode-btn"
                  :class="{ active: previewMode === 'edit' }"
                  @click="previewMode = 'edit'"
                >
                  <el-icon :size="14"><EditPen /></el-icon>
                  编辑
                </button>
                <button
                  class="mode-btn"
                  :class="{ active: previewMode === 'split' }"
                  @click="previewMode = 'split'"
                >
                  分屏
                </button>
                <button
                  class="mode-btn"
                  :class="{ active: previewMode === 'preview' }"
                  @click="previewMode = 'preview'"
                >
                  <el-icon :size="14"><View /></el-icon>
                  预览
                </button>
              </div>
            </div>

            <div class="editor-toolbar">
              <el-upload
                action=""
                :show-file-list="false"
                :before-upload="handleContentImageUpload"
                accept="image/*"
              >
                <button type="button" class="toolbar-btn" :disabled="uploadingImage">
                  <el-icon :size="16"><Picture /></el-icon>
                  插入图片
                </button>
              </el-upload>
            </div>

            <div class="editor-body" :class="previewMode">
              <textarea
                v-if="previewMode !== 'preview'"
                v-model="form.content"
                placeholder="使用 Markdown 编写文章内容..."
                class="editor-textarea"
              />
              <div
                v-if="previewMode !== 'edit'"
                class="editor-preview markdown-body"
                v-html="previewHtml"
              />
            </div>
          </div>

          <!-- 封面图片 -->
          <div class="form-group">
            <label class="form-label">封面图片</label>
            <div class="cover-input-wrapper">
              <input
                v-model="form.coverImage"
                type="text"
                placeholder="封面图片 URL（选填）"
                class="cover-input"
              >
              <el-upload
                action=""
                :show-file-list="false"
                :before-upload="handleCoverImageUpload"
                accept="image/*"
              >
                <button type="button" class="btn-icon" :disabled="coverUploading">
                  <el-icon :size="18"><Upload /></el-icon>
                </button>
              </el-upload>
            </div>
            <div v-if="form.coverImage" class="cover-preview">
              <img :src="form.coverImage" alt="封面预览">
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧属性面板 -->
      <aside class="edit-sidebar">
        <div class="sidebar-card">
          <h3 class="sidebar-title">发布设置</h3>

          <div class="form-group">
            <label class="form-label">分类</label>
            <select v-model="form.categoryId" class="form-select">
              <option value="">选择分类</option>
              <option v-for="cat in categoryOptions" :key="cat.value" :value="cat.value">
                {{ cat.label }}
              </option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">标签</label>
            <select class="form-select" @change="(e) => insertTag((e.target as HTMLSelectElement).value)">
              <option value="">添加标签...</option>
              <option v-for="tag in tags" :key="tag.id" :value="tag.id">
                {{ tag.name }}
              </option>
            </select>
            <div v-if="form.tagIds.length > 0" class="selected-tags">
              <span
                v-for="tagId in form.tagIds"
                :key="tagId"
                class="tag-item"
              >
                {{ getTagName(tagId) }}
                <button class="tag-remove" @click="removeTag(tagId)">×</button>
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.post-edit {
  max-width: 100%;
}

/* 页面标题 */
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-xl);
  flex-wrap: wrap;
  gap: var(--space-md);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.btn-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all var(--transition-fast);
  flex-shrink: 0;
}

.btn-icon:hover {
  background: var(--bg-tertiary);
  color: var(--primary-color);
}

.title-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.page-title {
  font-size: 1.5rem;
  margin: 0;
}

.save-status {
  font-size: 0.85rem;
}

.status-saving {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--text-muted);
}

.spinner {
  width: 12px;
  height: 12px;
  border: 2px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.status-saved {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  color: #10b981;
}

.status-time {
  color: var(--text-muted);
}

.header-actions {
  display: flex;
  gap: var(--space-sm);
}

.btn-primary,
.btn-secondary {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  height: 44px;
  padding: 0 var(--space-lg);
  font-size: 0.95rem;
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(124, 107, 255, 0.3);
}

.btn-secondary {
  background: var(--bg-primary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--bg-tertiary);
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 编辑布局 */
.edit-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: var(--space-xl);
  align-items: start;
}

.edit-main {
  min-width: 0;
}

.editor-card {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  padding: var(--space-xl);
}

/* 表单样式 */
.form-group {
  margin-bottom: var(--space-lg);
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: var(--space-sm);
}

.title-input {
  width: 100%;
  height: 52px;
  padding: 0 var(--space-md);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 1.25rem;
  font-weight: 600;
  transition: all var(--transition-fast);
}

.title-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.title-input::placeholder {
  color: var(--text-muted);
}

.slug-input-wrapper {
  display: flex;
  align-items: center;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  transition: all var(--transition-fast);
}

.slug-input-wrapper:focus-within {
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.slug-prefix {
  padding: 0 var(--space-sm) 0 var(--space-md);
  color: var(--text-muted);
  font-size: 0.95rem;
  font-family: monospace;
}

.slug-input {
  flex: 1;
  height: 44px;
  padding: 0 var(--space-md) 0 0;
  border: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 0.95rem;
  font-family: monospace;
}

.slug-input:focus {
  outline: none;
}

.excerpt-input {
  width: 100%;
  padding: var(--space-md);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 0.95rem;
  line-height: 1.6;
  resize: vertical;
  transition: all var(--transition-fast);
}

.excerpt-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.char-count {
  text-align: right;
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: var(--space-xs);
}

/* 编辑器 */
.editor-group {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) var(--space-md);
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-color);
}

.editor-modes {
  display: flex;
  gap: var(--space-xs);
}

.mode-btn {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.mode-btn:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.mode-btn.active {
  background: var(--primary-light);
  color: var(--primary-color);
}

.editor-toolbar {
  padding: var(--space-sm) var(--space-md);
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-primary);
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
  color: var(--text-secondary);
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.toolbar-btn:hover:not(:disabled) {
  background: var(--primary-light);
  color: var(--primary-color);
  border-color: var(--primary-color);
}

.toolbar-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.editor-body {
  display: grid;
  min-height: 500px;
}

.editor-body.edit {
  grid-template-columns: 1fr;
}

.editor-body.split {
  grid-template-columns: 1fr 1fr;
}

.editor-body.preview {
  grid-template-columns: 1fr;
}

.editor-textarea {
  width: 100%;
  height: 100%;
  min-height: 500px;
  padding: var(--space-md);
  border: none;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 0.9rem;
  line-height: 1.7;
  resize: none;
  outline: none;
}

.editor-preview {
  padding: var(--space-lg);
  background: var(--bg-secondary);
  border-left: 1px solid var(--border-color);
  overflow-y: auto;
  max-height: 600px;
}

.editor-body.edit .editor-preview,
.editor-body.preview .editor-textarea {
  display: none;
}

.editor-body.preview .editor-preview {
  border-left: none;
}

/* 封面图片 */
.cover-input-wrapper {
  display: flex;
  gap: var(--space-sm);
}

.cover-input {
  flex: 1;
  height: 44px;
  padding: 0 var(--space-md);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 0.95rem;
  transition: all var(--transition-fast);
}

.cover-input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.cover-preview {
  margin-top: var(--space-md);
}

.cover-preview img {
  max-width: 100%;
  max-height: 200px;
  border-radius: var(--radius-md);
  object-fit: cover;
  border: 1px solid var(--border-color);
}

/* 侧边栏 */
.edit-sidebar {
  position: sticky;
  top: 88px;
}

.sidebar-card {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-color);
  padding: var(--space-lg);
}

.sidebar-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 var(--space-lg);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--border-color);
}

.form-select {
  width: 100%;
  height: 44px;
  padding: 0 var(--space-md);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 0.95rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.form-select:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-top: var(--space-sm);
}

.tag-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: 4px 10px;
  background: var(--primary-light);
  color: var(--primary-color);
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 500;
}

.tag-remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: transparent;
  color: var(--primary-color);
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.tag-remove:hover {
  background: var(--primary-color);
  color: white;
}

/* 响应式 */
@media (max-width: 1024px) {
  .edit-layout {
    grid-template-columns: 1fr;
  }

  .edit-sidebar {
    position: static;
  }

  .editor-body.split {
    grid-template-columns: 1fr;
  }

  .editor-preview {
    border-left: none;
    border-top: 1px solid var(--border-color);
  }
}

@media (max-width: 640px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
  }

  .btn-primary,
  .btn-secondary {
    flex: 1;
    justify-content: center;
  }

  .editor-card {
    padding: var(--space-lg);
  }
}
</style>
