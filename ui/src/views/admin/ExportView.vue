<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, Document, DataLine, Files } from '@element-plus/icons-vue'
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
    <div class="page-header">
      <h2 class="page-title">数据导出</h2>
    </div>

    <div class="export-grid">
      <!-- JSON 导出 -->
      <el-card shadow="hover" class="export-card">
        <div class="export-card-content">
          <div class="export-icon">
            <el-icon :size="48" color="#409EFF"><DataLine /></el-icon>
          </div>
          <div class="export-info">
            <h3>导出为 JSON</h3>
            <p>导出所有数据（文章、分类、标签、评论）为 JSON 格式，便于数据迁移和备份。</p>
          </div>
          <el-button
            type="primary"
            :loading="exporting.json"
            @click="handleExportJson"
            class="export-btn"
          >
            <el-icon><Download /></el-icon>
            导出 JSON
          </el-button>
        </div>
      </el-card>

      <!-- Markdown 导出 -->
      <el-card shadow="hover" class="export-card">
        <div class="export-card-content">
          <div class="export-icon">
            <el-icon :size="48" color="#67C23A"><Document /></el-icon>
          </div>
          <div class="export-info">
            <h3>导出为 Markdown</h3>
            <p>导出文章为 Markdown 格式，包含 Frontmatter 元数据，便于迁移到其他平台。</p>
          </div>
          <div class="export-options">
            <el-radio-group v-model="markdownStatus" size="small">
              <el-radio-button value="all">全部</el-radio-button>
              <el-radio-button value="published">已发布</el-radio-button>
              <el-radio-button value="draft">草稿</el-radio-button>
            </el-radio-group>
          </div>
          <el-button
            type="success"
            :loading="exporting.markdown"
            @click="handleExportMarkdown"
            class="export-btn"
          >
            <el-icon><Download /></el-icon>
            导出 Markdown
          </el-button>
        </div>
      </el-card>

      <!-- 使用说明 -->
      <el-card shadow="hover" class="export-card help-card">
        <template #header>
          <div class="card-header">
            <el-icon><Files /></el-icon>
            <span>导出说明</span>
          </div>
        </template>
        <div class="help-content">
          <h4>JSON 导出</h4>
          <ul>
            <li>包含完整的数据结构：文章、分类、标签、评论</li>
            <li>适合用于数据备份和迁移</li>
            <li>可通过 API 重新导入数据</li>
          </ul>

          <h4>Markdown 导出</h4>
          <ul>
            <li>每篇文章导出为独立的 Markdown 文件</li>
            <li>包含 YAML Frontmatter 元数据（标题、分类、标签等）</li>
            <li>适合迁移到其他静态站点生成器（如 Hugo、Hexo、Jekyll）</li>
          </ul>

          <h4>数据库备份</h4>
          <ul>
            <li>服务器管理员可使用命令行工具进行完整备份</li>
            <li>命令: <code>pnpm run backup</code></li>
            <li>备份文件保存在 <code>backups/</code> 目录</li>
          </ul>
        </div>
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.export-view {
  max-width: 1200px;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 600;
  margin: 0;
  color: var(--el-text-color-primary);
}

.export-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: 20px;
}

.export-card {
  transition: transform 0.2s;
}

.export-card:hover {
  transform: translateY(-2px);
}

.export-card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 20px;
}

.export-icon {
  margin-bottom: 16px;
}

.export-info {
  margin-bottom: 20px;
}

.export-info h3 {
  margin: 0 0 8px 0;
  font-size: 1.2rem;
  color: var(--el-text-color-primary);
}

.export-info p {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 0.9rem;
  line-height: 1.5;
}

.export-options {
  margin-bottom: 16px;
}

.export-btn {
  width: 100%;
  max-width: 200px;
}

.help-card {
  grid-column: 1 / -1;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.help-content {
  color: var(--el-text-color-regular);
}

.help-content h4 {
  margin: 16px 0 8px 0;
  font-size: 1rem;
  color: var(--el-text-color-primary);
}

.help-content h4:first-child {
  margin-top: 0;
}

.help-content ul {
  margin: 0;
  padding-left: 20px;
}

.help-content li {
  margin: 4px 0;
  line-height: 1.6;
}

.help-content code {
  background: var(--el-fill-color-light);
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'SF Mono', monospace;
  font-size: 0.9em;
}

@media (max-width: 768px) {
  .export-grid {
    grid-template-columns: 1fr;
  }

  .help-card {
    grid-column: 1;
  }
}
</style>
