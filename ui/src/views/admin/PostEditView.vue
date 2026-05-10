<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAdminPost, createAdminPost, updateAdminPost, getMetadata } from '@/api/admin'
import { uploadImage } from '@/api/admin'
import markdownit from 'markdown-it'
import type MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import { Upload, Picture, Loading, Check, DocumentChecked } from '@element-plus/icons-vue'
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
  return form.value.content ? md.render(form.value.content) : '<p style="color: #909399;">开始编写内容...</p>'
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
      clearDraft() // 清除草稿
    } else {
      await createAdminPost(payload)
      ElMessage.success('文章已创建')
      clearDraft() // 清除草稿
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

// 保存草稿到 localStorage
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

// 加载草稿
function loadDraft() {
  const draftJson = localStorage.getItem(DRAFT_KEY.value)
  if (draftJson) {
    try {
      const draft = JSON.parse(draftJson)
      // 如果是编辑模式，检查草稿是否比当前文章新
      if (isEdit.value) {
        // 可以添加逻辑比较草稿和服务器数据的时间戳
        // 暂时直接加载草稿
      }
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

// 清除草稿
function clearDraft() {
  localStorage.removeItem(DRAFT_KEY.value)
  lastSavedAt.value = null
}

// 自动保存
function startAutoSave() {
  autoSaveInterval = window.setInterval(() => {
    if (form.value.title || form.value.content) {
      autoSaveStatus.value = 'saving'
      saveDraft()
    }
  }, 30000) // 每 30 秒自动保存
}

// 手动触发保存
function handleManualSaveDraft() {
  autoSaveStatus.value = 'saving'
  saveDraft()
  ElMessage.success('草稿已保存')
}

// 处理内容图片上传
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
    // 如果是编辑模式，传入文章ID关联图片
    const postId = isEdit.value ? (route.params.id as string) : undefined
    const res = await uploadImage(file, postId)
    if (res.success) {
      // 在光标位置插入图片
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

// 处理封面图片上传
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
    // 如果是编辑模式，传入文章ID关联图片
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
  return false // 阻止默认上传行为
}

// 格式化最后保存时间
const lastSavedText = computed(() => {
  if (!lastSavedAt.value) return ''
  const now = new Date()
  const diff = now.getTime() - lastSavedAt.value.getTime()
  if (diff < 60000) return '刚刚保存'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前保存`
  return lastSavedAt.value.toLocaleTimeString('zh-CN')
})

onMounted(() => {
  loadData().then(() => {
    // 加载数据后，尝试加载草稿（仅新建文章时）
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
  // 离开时保存一次草稿
  if (!isEdit.value && (form.value.title || form.value.content)) {
    saveDraft()
  }
})
</script>

<template>
  <div class="post-edit" v-loading="loading">
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">{{ isEdit ? '编辑文章' : '写文章' }}</h2>
        <div class="auto-save-status">
          <el-tag v-if="autoSaveStatus === 'saving'" size="small" type="info">
            <el-icon class="is-loading"><Loading /></el-icon>
            保存中...
          </el-tag>
          <el-tag v-else-if="autoSaveStatus === 'saved'" size="small" type="success">
            <el-icon><Check /></el-icon>
            已保存
          </el-tag>
          <span v-else-if="lastSavedText" class="saved-time">{{ lastSavedText }}</span>
        </div>
      </div>
      <div class="header-actions">
        <el-button @click="handleManualSaveDraft" :loading="saving">
          <el-icon><DocumentChecked /></el-icon>
          保存草稿
        </el-button>
        <el-button type="primary" @click="handlePublish" :loading="saving">
          {{ isEdit ? '更新发布' : '发布' }}
        </el-button>
      </div>
    </div>

    <div class="edit-layout">
      <!-- 左侧编辑器 -->
      <div class="edit-main">
        <el-card shadow="never">
          <el-form label-position="top">
            <el-form-item label="标题">
              <el-input
                v-model="form.title"
                placeholder="输入文章标题"
                size="large"
                clearable
              />
            </el-form-item>

            <el-form-item label="URL 标识">
              <el-input
                v-model="form.slug"
                placeholder="url-slug"
                clearable
                :disabled="slugAutoGen && !isEdit"
              >
                <template #prepend>/post/</template>
              </el-input>
            </el-form-item>

            <el-form-item label="摘要">
              <el-input
                v-model="form.excerpt"
                :rows="3"
                type="textarea"
                placeholder="文章摘要（选填）"
                maxlength="300"
                show-word-limit
              />
            </el-form-item>

            <!-- Markdown 编辑器 -->
            <el-form-item label="内容">
              <div class="editor-toolbar">
                <el-radio-group v-model="previewMode" size="small">
                  <el-radio-button value="edit">编辑</el-radio-button>
                  <el-radio-button value="split">分屏</el-radio-button>
                  <el-radio-button value="preview">预览</el-radio-button>
                </el-radio-group>
                <el-upload
                  class="content-image-upload"
                  action=""
                  :show-file-list="false"
                  :before-upload="handleContentImageUpload"
                  accept="image/*"
                >
                  <el-button size="small" :loading="uploadingImage">
                    <el-icon><Picture /></el-icon>
                    插入图片
                  </el-button>
                </el-upload>
              </div>

              <div class="editor-body" :class="previewMode">
                <el-input
                  v-if="previewMode !== 'preview'"
                  v-model="form.content"
                  type="textarea"
                  :rows="20"
                  placeholder="使用 Markdown 编写文章内容..."
                  class="editor-textarea"
                />
                <div
                  v-if="previewMode !== 'edit'"
                  class="editor-preview markdown-body"
                  v-html="previewHtml"
                />
              </div>
            </el-form-item>

            <el-form-item label="封面图片">
              <div class="cover-upload-wrapper">
                <el-input
                  v-model="form.coverImage"
                  placeholder="封面图片 URL（选填）"
                  clearable
                >
                  <template #append>
                    <el-upload
                      action=""
                      :show-file-list="false"
                      :before-upload="handleCoverImageUpload"
                      accept="image/*"
                    >
                      <el-button :loading="coverUploading">
                        <el-icon><Upload /></el-icon>
                      </el-button>
                    </el-upload>
                  </template>
                </el-input>
              </div>
              <div v-if="form.coverImage" class="cover-preview">
                <img :src="form.coverImage" alt="封面预览" />
              </div>
            </el-form-item>
          </el-form>
        </el-card>
      </div>

      <!-- 右侧属性面板 -->
      <div class="edit-sidebar">
        <el-card shadow="never">
          <template #header>发布设置</template>
          <el-form label-position="top">
            <el-form-item label="分类">
              <el-select
                v-model="form.categoryId"
                placeholder="选择分类"
                clearable
                style="width: 100%"
              >
                <el-option
                  v-for="cat in categoryOptions"
                  :key="cat.value"
                  :label="cat.label"
                  :value="cat.value"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="标签">
              <div class="tag-selector">
                <el-select
                  placeholder="添加标签..."
                  clearable
                  style="width: 100%"
                  @change="insertTag"
                  value-key="id"
                >
                  <el-option
                    v-for="tag in tags"
                    :key="tag.id"
                    :label="tag.name"
                    :value="tag.id"
                  />
                </el-select>
                <div class="selected-tags" v-if="form.tagIds.length > 0">
                  <el-tag
                    v-for="tagId in form.tagIds"
                    :key="tagId"
                    closable
                    size="small"
                    @close="removeTag(tagId)"
                  >
                    {{ getTagName(tagId) }}
                  </el-tag>
                </div>
              </div>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </div>
  </div>
</template>

<style scoped>
.post-edit {
  max-width: 1400px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
  color: var(--el-text-color-primary);
}

.header-actions {
  display: flex;
  gap: 8px;
}

.edit-layout {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 20px;
  align-items: start;
}

.edit-main {
  min-width: 0;
}

.edit-sidebar {
  position: sticky;
  top: 80px;
}

.editor-toolbar {
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.content-image-upload {
  display: inline-block;
}

.cover-upload-wrapper :deep(.el-input-group__append) {
  padding: 0;
}

.cover-upload-wrapper :deep(.el-input-group__append .el-button) {
  border: none;
  margin: 0;
  padding: 0 15px;
}

.auto-save-status {
  margin-left: 12px;
  display: inline-flex;
  align-items: center;
}

.saved-time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.header-left {
  display: flex;
  align-items: center;
}

.editor-body {
  border: 1px solid var(--el-border-color, #dcdfe6);
  border-radius: 4px;
  overflow: hidden;
}

.editor-body.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.editor-body.edit .editor-preview {
  display: none;
}

.editor-body.preview .editor-textarea {
  display: none;
}

.editor-textarea :deep(.el-textarea__inner) {
  border: none;
  border-radius: 0;
  font-family: 'SF Mono', 'Fira Code', monospace;
  font-size: 0.9rem;
  line-height: 1.7;
  resize: vertical;
}

.editor-preview {
  padding: 16px;
  min-height: 500px;
  max-height: 700px;
  overflow-y: auto;
  border-left: 1px solid var(--el-border-color, #dcdfe6);
  background: #fff;
}

.editor-body.edit .editor-preview {
  display: none;
}

.editor-body.preview .editor-textarea {
  display: none;
}

.editor-body.preview .editor-preview {
  border-left: none;
}

.cover-preview {
  margin-top: 8px;
}

.cover-preview img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 4px;
  object-fit: cover;
}

.tag-selector {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

@media (max-width: 900px) {
  .edit-layout {
    grid-template-columns: 1fr;
  }

  .edit-sidebar {
    position: static;
  }

  .editor-body.split {
    grid-template-columns: 1fr;
  }
}
</style>
