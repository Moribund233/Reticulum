<script setup lang="ts">
import { ref, watch } from 'vue'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import 'highlight.js/styles/github-dark.css'

interface Props {
  /** Markdown 内容 */
  content: string
  /** 是否显示目录 */
  showToc?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showToc: false,
})

const tocItems = ref<Array<{ level: number; text: string; id: string }>>([])
const renderedHtml = ref('')

/**
 * 创建 markdown-it 实例
 */
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: (str: string, lang: string): string => {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre class="hljs"><code>${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`
      } catch {
        // 高亮失败时返回普通代码块
      }
    }
    return `<pre class="hljs"><code>${md.utils.escapeHtml(str)}</code></pre>`
  },
})

/**
 * 生成唯一 ID
 */
function generateId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 50)
}

/**
 * 渲染 Markdown 内容
 */
function renderContent() {
  tocItems.value = []
  renderedHtml.value = md.render(props.content)
}

/**
 * 自定义标题渲染规则，生成 TOC
 */
md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  if (!token) {
    return self.renderToken(tokens, idx, options)
  }
  const level = parseInt(token.tag.charAt(1), 10)
  const nextToken = tokens[idx + 1]

  if (nextToken && nextToken.type === 'inline') {
    const text = nextToken.content
    const id = generateId(text)

    // 添加到 TOC
    if (props.showToc) {
      tocItems.value.push({ level, text, id })
    }

    // 添加 id 属性到标题
    token.attrSet('id', id)
  }

  return self.renderToken(tokens, idx, options)
}

/**
 * 点击 TOC 跳转到对应标题
 */
function scrollToHeading(id: string) {
  const element = document.getElementById(id)
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// 初始渲染
renderContent()

/**
 * 监听内容变化，重新渲染
 */
watch(() => props.content, () => {
  renderContent()
})
</script>

<template>
  <div class="markdown-wrapper">
    <!-- 目录 -->
    <aside v-if="showToc && tocItems.length > 0" class="toc-sidebar">
      <h3 class="toc-title">目录</h3>
      <ul class="toc-list">
        <li
          v-for="item in tocItems"
          :key="item.id"
          :class="['toc-item', `toc-level-${item.level}`]"
          @click="scrollToHeading(item.id)"
        >
          {{ item.text }}
        </li>
      </ul>
    </aside>

    <!-- 内容 -->
    <div
      class="markdown-content"
      v-html="renderedHtml"
    />
  </div>
</template>

<style scoped>
.markdown-wrapper {
  display: flex;
  gap: var(--space-2xl);
}

.toc-sidebar {
  position: sticky;
  top: 88px;
  width: 240px;
  height: fit-content;
  flex-shrink: 0;
}

.toc-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-md);
  padding-left: var(--space-sm);
}

.toc-list {
  list-style: none;
}

.toc-item {
  padding: var(--space-sm) var(--space-md);
  margin-bottom: var(--space-xs);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.4;
}

.toc-item:hover {
  background: var(--bg-primary);
  color: var(--primary-color);
}

.toc-level-2 {
  padding-left: var(--space-md);
}

.toc-level-3 {
  padding-left: var(--space-lg);
  font-size: 0.85rem;
}

.toc-level-4,
.toc-level-5,
.toc-level-6 {
  padding-left: var(--space-xl);
  font-size: 0.8rem;
}

.markdown-content {
  flex: 1;
  min-width: 0;
}

/* Markdown 内容样式 */
:deep(.markdown-content) {
  color: var(--text-primary);
  line-height: 1.8;
}

:deep(.markdown-content h1),
:deep(.markdown-content h2),
:deep(.markdown-content h3),
:deep(.markdown-content h4),
:deep(.markdown-content h5),
:deep(.markdown-content h6) {
  margin-top: var(--space-xl);
  margin-bottom: var(--space-md);
  font-weight: 600;
  line-height: 1.4;
}

:deep(.markdown-content h1) {
  font-size: 2rem;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: var(--space-md);
}

:deep(.markdown-content h2) {
  font-size: 1.5rem;
}

:deep(.markdown-content h3) {
  font-size: 1.25rem;
}

:deep(.markdown-content p) {
  margin-bottom: var(--space-md);
}

:deep(.markdown-content a) {
  color: var(--primary-color);
  text-decoration: none;
}

:deep(.markdown-content a:hover) {
  text-decoration: underline;
}

:deep(.markdown-content pre) {
  background: var(--bg-tertiary);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  overflow-x: auto;
  margin-bottom: var(--space-md);
}

:deep(.markdown-content code) {
  font-family: 'Fira Code', 'Consolas', monospace;
  font-size: 0.9em;
}

:deep(.markdown-content pre code) {
  background: none;
  padding: 0;
}

:deep(.markdown-content :not(pre) code) {
  background: var(--primary-light);
  color: var(--primary-color);
  padding: 2px 6px;
  border-radius: 4px;
}

:deep(.markdown-content ul),
:deep(.markdown-content ol) {
  margin-bottom: var(--space-md);
  padding-left: var(--space-lg);
}

:deep(.markdown-content li) {
  margin-bottom: var(--space-xs);
}

:deep(.markdown-content blockquote) {
  border-left: 4px solid var(--primary-color);
  padding-left: var(--space-md);
  margin-left: 0;
  margin-bottom: var(--space-md);
  color: var(--text-secondary);
}

:deep(.markdown-content img) {
  max-width: 100%;
  border-radius: var(--radius-md);
  margin: var(--space-md) 0;
}

:deep(.markdown-content table) {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: var(--space-md);
}

:deep(.markdown-content th),
:deep(.markdown-content td) {
  border: 1px solid var(--border-color);
  padding: var(--space-sm) var(--space-md);
  text-align: left;
}

:deep(.markdown-content th) {
  background: var(--bg-tertiary);
  font-weight: 600;
}

@media (max-width: 900px) {
  .markdown-wrapper {
    flex-direction: column;
  }

  .toc-sidebar {
    position: static;
    width: 100%;
    order: -1;
  }
}
</style>
