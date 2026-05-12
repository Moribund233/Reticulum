<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, Document, DataLine, InfoFilled, Loading } from '@element-plus/icons-vue'
import { exportJson, exportMarkdown } from '@/api/admin'

const exporting = ref({
  json: false,
  markdown: false
})

const markdownStatus = ref<'all' | 'published' | 'draft'>('all')

// 导出 JSON
async function handleExportJson() {
  exporting.value.json = true
  try {
    const response = await exportJson()
    if (response.success && response.data) {
      // 创建并下载 JSON 文件
      const blob = new Blob([JSON.stringify(response.data, null, 2)], {
        type: 'application/json'
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `reticulum-export-${Date.now()}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      ElMessage.success('JSON 数据导出成功')
    } else {
      ElMessage.error(response.error || '导出失败')
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  } finally {
    exporting.value.json = false
  }
}

// 导出 Markdown
async function handleExportMarkdown() {
  exporting.value.markdown = true
  try {
    const blob = await exportMarkdown(markdownStatus.value)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `reticulum-posts-${Date.now()}.md`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    ElMessage.success('Markdown 导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败')
  } finally {
    exporting.value.markdown = false
  }
}
</script>

<template>
  <div class="export-view">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">数据导出</h1>
        <p class="page-subtitle">导出博客数据用于备份或迁移</p>
      </div>
    </header>

    <div class="export-grid">
      <!-- JSON 导出 -->
      <div class="export-card">
        <div class="card-header">
          <div class="card-icon json">
            <el-icon :size="32"><DataLine /></el-icon>
          </div>
          <div class="card-title">
            <h3>导出为 JSON</h3>
            <p>完整数据备份</p>
          </div>
        </div>
        <div class="card-body">
          <p class="card-description">
            导出所有数据（文章、分类、标签、评论）为 JSON 格式，便于数据迁移和备份。
          </p>
          <ul class="feature-list">
            <li>包含完整的数据结构</li>
            <li>适合数据备份和迁移</li>
            <li>可通过 API 重新导入</li>
          </ul>
        </div>
        <div class="card-footer">
          <button
            class="btn-primary"
            :disabled="exporting.json"
            @click="handleExportJson"
          >
            <el-icon v-if="exporting.json" class="is-loading"><Loading /></el-icon>
            <el-icon v-else><Download /></el-icon>
            {{ exporting.json ? '导出中...' : '导出 JSON' }}
          </button>
        </div>
      </div>

      <!-- Markdown 导出 -->
      <div class="export-card">
        <div class="card-header">
          <div class="card-icon markdown">
            <el-icon :size="32"><Document /></el-icon>
          </div>
          <div class="card-title">
            <h3>导出为 Markdown</h3>
            <p>文章内容导出</p>
          </div>
        </div>
        <div class="card-body">
          <p class="card-description">
            导出文章为 Markdown 格式，包含 Frontmatter 元数据，便于迁移到其他平台。
          </p>
          <div class="export-options">
            <label class="option-label">导出范围：</label>
            <div class="option-tabs">
              <button
                class="option-tab"
                :class="{ active: markdownStatus === 'all' }"
                @click="markdownStatus = 'all'"
              >
                全部
              </button>
              <button
                class="option-tab"
                :class="{ active: markdownStatus === 'published' }"
                @click="markdownStatus = 'published'"
              >
                已发布
              </button>
              <button
                class="option-tab"
                :class="{ active: markdownStatus === 'draft' }"
                @click="markdownStatus = 'draft'"
              >
                草稿
              </button>
            </div>
          </div>
        </div>
        <div class="card-footer">
          <button
            class="btn-success"
            :disabled="exporting.markdown"
            @click="handleExportMarkdown"
          >
            <el-icon v-if="exporting.markdown" class="is-loading"><Loading /></el-icon>
            <el-icon v-else><Download /></el-icon>
            {{ exporting.markdown ? '导出中...' : '导出 Markdown' }}
          </button>
        </div>
      </div>

      <!-- 使用说明 -->
      <div class="info-card">
        <div class="info-header">
          <el-icon :size="24"><InfoFilled /></el-icon>
          <h3>导出说明</h3>
        </div>
        <div class="info-content">
          <div class="info-section">
            <h4>JSON 导出</h4>
            <p>包含完整的数据结构：文章、分类、标签、评论。适合用于数据备份和迁移，可通过 API 重新导入数据。</p>
          </div>
          <div class="info-section">
            <h4>Markdown 导出</h4>
            <p>每篇文章导出为独立的 Markdown 文件，包含 YAML Frontmatter 元数据（标题、分类、标签等）。适合迁移到其他静态站点生成器（如 Hugo、Hexo、Jekyll）。</p>
          </div>
          <div class="info-section">
            <h4>数据库备份</h4>
            <p>服务器管理员可使用命令行工具进行完整备份：</p>
            <code class="code-block">pnpm run backup</code>
            <p class="info-note">备份文件保存在 <code>backups/</code> 目录</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.export-view {
  max-width: 1200px;
}

.page-header {
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border-color);
}

.page-title {
  font-size: 1.875rem;
  margin: 0 0 8px 0;
  letter-spacing: -0.025em;
}

.page-subtitle {
  font-size: 1rem;
}

.export-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 24px;
}

.export-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  transition: all 0.2s ease;
}

.export-card:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.card-icon {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  flex-shrink: 0;
}

.card-icon.json {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #2563eb;
}

.card-icon.markdown {
  background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
  color: #059669;
}

.card-title h3 {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.card-title p {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin: 0;
}

.card-body {
  flex: 1;
}

.card-description {
  font-size: 0.95rem;
  line-height: 1.6;
  color: var(--text-secondary);
  margin: 0 0 16px 0;
}

.feature-list {
  margin: 0;
  padding-left: 20px;
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.feature-list li {
  margin: 8px 0;
}

.export-options {
  margin-top: 20px;
  padding: 16px;
  background: var(--bg-secondary);
  border-radius: 10px;
}

.option-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 10px;
}

.option-tabs {
  display: flex;
  gap: 8px;
}

.option-tab {
  flex: 1;
  padding: 8px 12px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.option-tab:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.option-tab.active {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: white;
}

.card-footer {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.btn-primary,
.btn-success {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 12px 24px;
  border: none;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: var(--primary-color);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-color-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.btn-success {
  background: #10b981;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #059669;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.btn-primary:disabled,
.btn-success:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.info-card {
  grid-column: 1 / -1;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 24px;
}

.info-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  color: var(--primary-color);
}

.info-header h3 {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.info-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}

.info-section h4 {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.info-section p {
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-secondary);
  margin: 0;
}

.code-block {
  display: block;
  margin: 12px 0;
  padding: 12px 16px;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-family: 'SF Mono', monospace;
  font-size: 0.85rem;
  color: var(--text-primary);
}

.info-note {
  font-size: 0.85rem;
  color: var(--text-tertiary);
  margin-top: 8px;
}

.info-note code {
  background: var(--card-bg);
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'SF Mono', monospace;
}

@media (max-width: 768px) {
  .export-grid {
    grid-template-columns: 1fr;
  }

  .info-card {
    grid-column: 1;
  }

  .info-content {
    grid-template-columns: 1fr;
  }

  .option-tabs {
    flex-direction: column;
  }
}
</style>
