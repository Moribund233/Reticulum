import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

/**
 * Markdown 渲染选项
 */
export interface MarkdownRenderOptions {
  /** 是否启用代码高亮 */
  highlight?: boolean
  /** 是否生成目录 */
  toc?: boolean
  /** 是否允许 HTML 标签 */
  html?: boolean
  /** 是否自动添加链接 */
  linkify?: boolean
  /** 是否自动转换换行 */
  breaks?: boolean
}

/**
 * 目录项
 */
export interface TocItem {
  level: number
  title: string
  anchor: string
}

/**
 * 渲染结果
 */
export interface RenderResult {
  html: string
  toc: TocItem[]
  excerpt: string
}

/**
 * Markdown 渲染器类
 */
export class MarkdownRenderer {
  private md: MarkdownIt
  private tocItems: TocItem[] = []

  constructor(options: MarkdownRenderOptions = {}) {
    const {
      highlight = true,
      toc = true,
      html = false,
      linkify = true,
      breaks = false
    } = options

    this.md = new MarkdownIt({
      html,
      linkify,
      breaks,
      typographer: true,
      highlight: highlight
        ? (str, lang) => {
            if (lang && hljs.getLanguage(lang)) {
              try {
                const result = hljs.highlight(str, { language: lang, ignoreIllegals: true })
                return `<pre class="hljs"><code class="language-${lang}">${result.value}</code></pre>`
              } catch {
                // 忽略错误，使用默认渲染
              }
            }
            return `<pre class="hljs"><code>${this.md.utils.escapeHtml(str)}</code></pre>`
          }
        : undefined
    })

    // 配置插件
    this.configurePlugins(toc)
  }

  /**
   * 配置 Markdown-it 插件
   * @param enableToc 是否启用目录
   */
  private configurePlugins(enableToc: boolean): void {
    // 添加锚点到标题
    if (enableToc) {
      this.md.renderer.rules.heading_open = (tokens, idx, options, _env, self) => {
        const token = tokens[idx]
        const level = parseInt(token.tag.slice(1), 10)

        // 获取标题内容
        const nextToken = tokens[idx + 1]
        if (nextToken && nextToken.type === 'inline') {
          const title = nextToken.content
          const anchor = this.generateAnchor(title)

          // 记录目录项
          this.tocItems.push({
            level,
            title,
            anchor
          })

          // 添加 id 属性
          token.attrSet('id', anchor)
        }

        return self.renderToken(tokens, idx, options)
      }
    }

    // 配置链接在新窗口打开
    this.md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
      const token = tokens[idx]
      const href = token.attrGet('href')

      // 外部链接在新窗口打开
      if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
        token.attrSet('target', '_blank')
        token.attrSet('rel', 'noopener noreferrer')
      }

      return self.renderToken(tokens, idx, options)
    }

    // 配置图片懒加载
    this.md.renderer.rules.image = (tokens, idx, options, _env, self) => {
      const token = tokens[idx]
      token.attrSet('loading', 'lazy')
      return self.renderToken(tokens, idx, options)
    }
  }

  /**
   * 生成锚点 ID
   * @param title 标题文本
   * @returns 锚点 ID
   */
  private generateAnchor(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 50)
  }

  /**
   * 渲染 Markdown 文本
   * @param content Markdown 内容
   * @returns 渲染结果
   */
  render(content: string): RenderResult {
    // 重置目录
    this.tocItems = []

    // 渲染 HTML
    const html = this.md.render(content)

    // 生成摘要（取前 200 个字符）
    const excerpt = this.generateExcerpt(content)

    return {
      html,
      toc: [...this.tocItems],
      excerpt
    }
  }

  /**
   * 仅渲染 HTML（不包含目录）
   * @param content Markdown 内容
   * @returns HTML 字符串
   */
  renderHtml(content: string): string {
    return this.md.render(content)
  }

  /**
   * 生成摘要
   * @param content Markdown 内容
   * @param maxLength 最大长度
   * @returns 摘要文本
   */
  generateExcerpt(content: string, maxLength: number = 200): string {
    // 移除 Markdown 标记
    const plainText = content
      .replace(/#{1,6}\s+/g, '') // 移除标题标记
      .replace(/\*\*|__/g, '') // 移除粗体标记
      .replace(/\*|_/g, '') // 移除斜体标记
      .replace(/`{1,3}[^`]*`{1,3}/g, '') // 移除代码标记
      .replace(/!\[.*?\]\(.*?\)/g, '') // 移除图片
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // 移除链接，保留文本
      .replace(/\n+/g, ' ') // 替换换行为空格
      .trim()

    if (plainText.length <= maxLength) {
      return plainText
    }

    // 截取到完整单词
    const truncated = plainText.substring(0, maxLength)
    const lastSpaceIndex = truncated.lastIndexOf(' ')

    if (lastSpaceIndex > maxLength * 0.8) {
      return truncated.substring(0, lastSpaceIndex) + '...'
    }

    return truncated + '...'
  }

  /**
   * 提取目录
   * @param content Markdown 内容
   * @returns 目录项数组
   */
  extractToc(content: string): TocItem[] {
    this.tocItems = []
    this.md.render(content)
    return [...this.tocItems]
  }
}

/**
 * 默认 Markdown 渲染器实例
 */
let defaultRenderer: MarkdownRenderer | null = null

/**
 * 获取默认 Markdown 渲染器
 * @returns MarkdownRenderer 实例
 */
export function getMarkdownRenderer(): MarkdownRenderer {
  if (!defaultRenderer) {
    defaultRenderer = new MarkdownRenderer()
  }
  return defaultRenderer
}

/**
 * 渲染 Markdown
 * @param content Markdown 内容
 * @param options 渲染选项
 * @returns 渲染结果
 */
export function renderMarkdown(content: string, options?: MarkdownRenderOptions): RenderResult {
  const renderer = options ? new MarkdownRenderer(options) : getMarkdownRenderer()
  return renderer.render(content)
}

/**
 * 渲染 Markdown 为 HTML
 * @param content Markdown 内容
 * @returns HTML 字符串
 */
export function renderMarkdownHtml(content: string): string {
  return getMarkdownRenderer().renderHtml(content)
}

/**
 * 生成摘要
 * @param content Markdown 内容
 * @param maxLength 最大长度
 * @returns 摘要文本
 */
export function generateExcerpt(content: string, maxLength?: number): string {
  return getMarkdownRenderer().generateExcerpt(content, maxLength)
}

export default {
  MarkdownRenderer,
  getMarkdownRenderer,
  renderMarkdown,
  renderMarkdownHtml,
  generateExcerpt
}
