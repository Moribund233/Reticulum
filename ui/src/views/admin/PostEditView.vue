<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAdminPost, createAdminPost, updateAdminPost, getMetadata } from '@/api/admin'
import markdownit from 'markdown-it'
import hljs from 'highlight.js'
import { Plus, Delete } from '@element-plus/icons-vue'
import type { Category, Tag } from '@/types'

const route = useRoute()
const router = useRouter()
const isEdit = computed(() => !!route.params.id)

const md = markdownit({
  html: false,
  linkify: true,
  highlight(str: string, lang: string) {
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
      const post = postRes.data as any
      form.value.title = post.title || ''
      form.value.slug = post.slug || ''
      form.value.excerpt = post.excerpt || ''
      form.value.content = post.content || ''
      form.value.coverImage = post.coverImage || ''
      form.value.categoryId = post.category?.id || ''
      form.value.tagIds = post.tags?.map((t: any) => t.id) || []
      slugAutoGen.value = false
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
    } else {
      await createAdminPost(payload)
      ElMessage.success('文章已创建')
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

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="post-edit" v-loading="loading">
    <div class="page-header">
      <div class="header-left">
        <h2 class="page-title">{{ isEdit ? '编辑文章' : '写文章' }}</h2>
      </div>
      <div class="header-actions">
        <el-button @click="handleSave()" :loading="saving">保存草稿</el-button>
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
              <el-input
                v-model="form.coverImage"
                placeholder="封面图片 URL（选填）"
                clearable
              />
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
