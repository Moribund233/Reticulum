<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Refresh, Download, Warning, Cpu, Monitor,
  DataLine, Delete, Document, Collection,
  Clock, Setting, TrendCharts, View, Timer,
  RefreshRight, InfoFilled, Check
} from '@element-plus/icons-vue'
import {
  getSystemStatus,
  getSystemStats,
  resetDatabase,
  resetRequestStats,
  formatBytes,
  formatUptime,
  getMemoryColor,
  type SystemStatus,
  type SystemStats
} from '@/api/system'

/**
 * 系统管理页面
 * 显示系统状态、资源监控和执行危险操作
 */

// 加载状态
const loading = ref(false)
const resetting = ref(false)
const exporting = ref({
  db: false,
  sql: false
})

// 系统状态数据
const systemStatus = ref<SystemStatus | null>(null)
const systemStats = ref<SystemStats | null>(null)

// 自动刷新定时器
let refreshTimer: number | null = null

// 计算属性：CPU 使用率
const cpuUsage = computed(() => {
  if (!systemStatus.value) return 0
  const loadavg = systemStatus.value.cpu.loadavg[0] || 0
  const cores = systemStatus.value.cpu.cores || 1
  return Math.min(100, Math.round((loadavg / cores) * 100))
})

// 计算属性：CPU 颜色
const cpuColor = computed(() => {
  const usage = cpuUsage.value
  if (usage < 60) return '#67c23a'
  if (usage < 80) return '#e6a23c'
  return '#f56c6c'
})

// 计算属性：内存颜色
const memoryColor = computed(() => {
  if (!systemStatus.value) return '#67c23a'
  return getMemoryColor(systemStatus.value.memory.percentage)
})

/**
 * 获取状态码样式类
 * @param code HTTP状态码
 * @returns 样式类名
 */
function getStatusCodeClass(code: number): string {
  if (code >= 200 && code < 300) return 'success'
  if (code >= 300 && code < 400) return 'redirect'
  if (code >= 400 && code < 500) return 'warning'
  if (code >= 500) return 'error'
  return 'default'
}

/**
 * 重置请求统计
 */
async function handleResetStats() {
  try {
    await ElMessageBox.confirm(
      '确定要重置请求统计数据吗？\n这将清空内存中的请求计数和响应时间统计。',
      '确认重置',
      {
        type: 'warning',
        confirmButtonText: '确认重置',
        cancelButtonText: '取消'
      }
    )
    const res = await resetRequestStats()
    if (res.success) {
      ElMessage.success('请求统计数据已重置')
      await loadSystemStatus()
    } else {
      ElMessage.error(res.message || '重置失败')
    }
  } catch {
    // 取消操作
  }
}

/**
 * 加载系统状态
 */
async function loadSystemStatus() {
  try {
    const [statusRes, statsRes] = await Promise.all([
      getSystemStatus(),
      getSystemStats()
    ])

    if (statusRes.success && statusRes.data) {
      systemStatus.value = statusRes.data
    }
    if (statsRes.success && statsRes.data) {
      systemStats.value = statsRes.data
    }
  } catch (error) {
    console.error('Load system status error:', error)
  }
}

/**
 * 刷新数据
 */
async function handleRefresh() {
  loading.value = true
  await loadSystemStatus()
  loading.value = false
  ElMessage.success('数据已刷新')
}

/**
 * 导出数据库
 */
async function handleExportDB() {
  try {
    exporting.value.db = true
    const res = await fetch('/api/admin/system/export-db', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
    const data = await res.json()

    if (data.success && data.data) {
      // 触发下载
      const downloadRes = await fetch(data.data.downloadUrl, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        }
      })
      const blob = await downloadRes.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = data.data.filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      ElMessage.success('数据库导出成功')
    } else {
      ElMessage.error(data.message || '导出失败')
    }
  } catch (error) {
    console.error('Export DB error:', error)
    ElMessage.error('导出失败')
  } finally {
    exporting.value.db = false
  }
}

/**
 * 导出 SQL
 */
async function handleExportSQL() {
  try {
    exporting.value.sql = true
    const res = await fetch('/api/admin/system/export-sql', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    })
    const data = await res.json()

    if (data.success && data.data) {
      // 触发下载
      const downloadRes = await fetch(data.data.downloadUrl, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        }
      })
      const blob = await downloadRes.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = data.data.filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      ElMessage.success('SQL 导出成功')
    } else {
      ElMessage.error(data.message || '导出失败')
    }
  } catch (error) {
    console.error('Export SQL error:', error)
    ElMessage.error('导出失败')
  } finally {
    exporting.value.sql = false
  }
}

/**
 * 重置数据库
 */
async function handleResetDB() {
  try {
    await ElMessageBox.confirm(
      '警告：此操作将清空所有数据并重新初始化数据库！\n\n' +
      '此操作不可恢复，请确保已备份重要数据。\n\n' +
      '确定要继续吗？',
      '危险操作确认',
      {
        type: 'error',
        confirmButtonText: '我确定要重置',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger'
      }
    )

    // 二次确认
    await ElMessageBox.confirm(
      '请再次确认：您真的要重置整个数据库吗？\n\n' +
      '所有文章、分类、标签、评论等数据都将被删除！',
      '最终确认',
      {
        type: 'error',
        confirmButtonText: '确认重置',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger'
      }
    )

    resetting.value = true
    const res = await resetDatabase(true)
    if (res.success) {
      ElMessage.success('数据库已重置')
      // 重置后刷新数据
      await loadSystemStatus()
    } else {
      ElMessage.error(res.message || '重置失败')
    }
  } catch {
    // 取消操作
  } finally {
    resetting.value = false
  }
}

/**
 * 启动自动刷新
 */
function startAutoRefresh() {
  refreshTimer = window.setInterval(() => {
    loadSystemStatus()
  }, 30000) // 每30秒刷新一次
}

/**
 * 停止自动刷新
 */
function stopAutoRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

onMounted(() => {
  loadSystemStatus()
  startAutoRefresh()
})

// 组件卸载时停止定时器
import { onUnmounted } from 'vue'
onUnmounted(() => {
  stopAutoRefresh()
})
</script>

<template>
  <div class="system-manager-view">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">系统管理</h1>
        <p class="page-subtitle">监控系统状态和执行维护操作</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary" :disabled="loading" @click="handleRefresh">
          <el-icon v-if="loading" class="is-loading"><Refresh /></el-icon>
          <el-icon v-else><Refresh /></el-icon>
          刷新
        </button>
      </div>
    </header>

    <!-- 系统状态卡片 -->
    <div class="section">
      <h2 class="section-title">
        <el-icon><Monitor /></el-icon>
        系统状态
      </h2>
      <div class="stats-grid">
        <!-- 运行时间 -->
        <div class="stat-card">
          <div class="stat-icon blue">
            <el-icon :size="24"><Clock /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStatus ? formatUptime(systemStatus.uptime) : '-' }}</span>
            <span class="stat-label">运行时间</span>
          </div>
        </div>

        <!-- Node.js 版本 -->
        <div class="stat-card">
          <div class="stat-icon green">
            <el-icon :size="24"><Cpu /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStatus?.nodeVersion || '-' }}</span>
            <span class="stat-label">Node.js 版本</span>
          </div>
        </div>

        <!-- 环境 -->
        <div class="stat-card">
          <div class="stat-icon purple">
            <el-icon :size="24"><Setting /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStatus?.environment || '-' }}</span>
            <span class="stat-label">运行环境</span>
          </div>
        </div>

        <!-- 应用版本 -->
        <div class="stat-card">
          <div class="stat-icon orange">
            <el-icon :size="24"><Document /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStatus?.appVersion || '-' }}</span>
            <span class="stat-label">应用版本</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 资源监控 -->
    <div class="section">
      <h2 class="section-title">
        <el-icon><DataLine /></el-icon>
        资源监控
      </h2>
      <div class="resource-grid">
        <!-- CPU 使用率 -->
        <div class="resource-card">
          <div class="resource-header">
            <span class="resource-name">CPU 使用率</span>
            <span class="resource-value" :style="{ color: cpuColor }">{{ cpuUsage }}%</span>
          </div>
          <el-progress
            :percentage="cpuUsage"
            :color="cpuColor"
            :stroke-width="12"
            :show-text="false"
          />
          <div class="resource-detail">
            核心数: {{ systemStatus?.cpu.cores || '-' }} |
            负载: {{ systemStatus?.cpu.loadavg.map(l => l.toFixed(2)).join(', ') || '-' }}
          </div>
        </div>

        <!-- 内存使用率 -->
        <div class="resource-card">
          <div class="resource-header">
            <span class="resource-name">内存使用率</span>
            <span class="resource-value" :style="{ color: memoryColor }">
              {{ systemStatus?.memory.percentage || 0 }}%
            </span>
          </div>
          <el-progress
            :percentage="systemStatus?.memory.percentage || 0"
            :color="memoryColor"
            :stroke-width="12"
            :show-text="false"
          />
          <div class="resource-detail">
            已用: {{ systemStatus ? formatBytes(systemStatus.memory.used) : '-' }} /
            总计: {{ systemStatus ? formatBytes(systemStatus.memory.total) : '-' }}
          </div>
        </div>

        <!-- 进程内存 -->
        <div class="resource-card">
          <div class="resource-header">
            <span class="resource-name">进程内存 (RSS)</span>
            <span class="resource-value">
              {{ systemStatus ? formatBytes(systemStatus.memory.rss) : '-' }}
            </span>
          </div>
          <div class="resource-detail">
            Heap 已用: {{ systemStatus ? formatBytes(systemStatus.memory.heapUsed) : '-' }} /
            {{ systemStatus ? formatBytes(systemStatus.memory.heapTotal) : '-' }}
          </div>
        </div>

        <!-- 数据库大小 -->
        <div class="resource-card">
          <div class="resource-header">
            <span class="resource-name">数据库大小</span>
            <span class="resource-value">
              {{ systemStatus ? formatBytes(systemStatus.database.size) : '-' }}
            </span>
          </div>
          <div class="resource-detail">
            路径: {{ systemStatus?.database.path || '-' }}
          </div>
        </div>
      </div>
    </div>

    <!-- 请求统计 -->
    <div class="section">
      <h2 class="section-title">
        <el-icon><TrendCharts /></el-icon>
        请求统计
        <button class="btn-text" @click="handleResetStats">
          <el-icon><RefreshRight /></el-icon>
          重置统计
        </button>
      </h2>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon blue">
            <el-icon :size="24"><View /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStats?.totalRequests || 0 }}</span>
            <span class="stat-label">API请求数</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">
            <el-icon :size="24"><Document /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStats?.totalPageViews || 0 }}</span>
            <span class="stat-label">页面浏览数</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">
            <el-icon :size="24"><Timer /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStats?.avgResponseTime || 0 }}ms</span>
            <span class="stat-label">平均响应时间</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" :class="{ 'red': (systemStats?.errorCount || 0) > 0, 'green': (systemStats?.errorCount || 0) === 0 }">
            <el-icon :size="24"><Warning /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStats?.errorCount || 0 }}</span>
            <span class="stat-label">5xx错误</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" :class="{ 'orange': (systemStats?.warnCount || 0) > 0, 'green': (systemStats?.warnCount || 0) === 0 }">
            <el-icon :size="24"><InfoFilled /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStats?.warnCount || 0 }}</span>
            <span class="stat-label">4xx错误</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">
            <el-icon :size="24"><Check /></el-icon>
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ systemStats?.infoCount || 0 }}</span>
            <span class="stat-label">成功请求</span>
          </div>
        </div>
      </div>
      <!-- 状态码分布 -->
      <div v-if="systemStats?.statusCodes && Object.keys(systemStats.statusCodes).length > 0" class="status-codes">
        <h4>状态码分布</h4>
        <div class="status-code-list">
          <div v-for="(count, code) in systemStats.statusCodes" :key="code" class="status-code-item">
            <span class="status-code" :class="getStatusCodeClass(Number(code))">{{ code }}</span>
            <span class="status-count">{{ count }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 数据导出 -->
    <div class="section">
      <h2 class="section-title">
        <el-icon><Download /></el-icon>
        数据导出
      </h2>
      <div class="action-cards">
        <div class="action-card">
          <div class="action-icon">
            <el-icon :size="32"><Collection /></el-icon>
          </div>
          <div class="action-content">
            <h3>导出数据库文件</h3>
            <p>下载 SQLite 数据库文件 (.db)</p>
          </div>
          <button class="btn-primary" :disabled="exporting.db" @click="handleExportDB">
            <el-icon v-if="exporting.db" class="is-loading"><Refresh /></el-icon>
            <el-icon v-else><Download /></el-icon>
            {{ exporting.db ? '导出中...' : '导出' }}
          </button>
        </div>

        <div class="action-card">
          <div class="action-icon">
            <el-icon :size="32"><Document /></el-icon>
          </div>
          <div class="action-content">
            <h3>导出 SQL 文件</h3>
            <p>下载 SQL 转储文件 (.sql)</p>
          </div>
          <button class="btn-primary" :disabled="exporting.sql" @click="handleExportSQL">
            <el-icon v-if="exporting.sql" class="is-loading"><Refresh /></el-icon>
            <el-icon v-else><Download /></el-icon>
            {{ exporting.sql ? '导出中...' : '导出' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 危险操作区域 -->
    <div class="section danger-section">
      <h2 class="section-title danger">
        <el-icon><Warning /></el-icon>
        危险操作区域
      </h2>
      <div class="danger-card">
        <div class="danger-icon">
          <el-icon :size="48" color="#f56c6c"><Delete /></el-icon>
        </div>
        <div class="danger-content">
          <h3>重置数据库</h3>
          <p class="danger-description">
            警告：此操作将删除所有数据并重新初始化数据库！<br>
            所有文章、分类、标签、评论、用户等数据都将被永久删除，不可恢复。
          </p>
        </div>
        <button class="btn-danger" :disabled="resetting" @click="handleResetDB">
          <el-icon v-if="resetting" class="is-loading"><Refresh /></el-icon>
          <el-icon v-else><Delete /></el-icon>
          {{ resetting ? '重置中...' : '重置数据库' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.system-manager-view {
  padding: 24px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: var(--text-primary);
}

.page-subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.section {
  margin-bottom: 32px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 16px 0;
  color: var(--text-primary);
}

.section-title.danger {
  color: #f56c6c;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.stat-icon.blue {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-icon.green {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-icon.purple {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.orange {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.resource-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.resource-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.resource-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.resource-name {
  font-size: 14px;
  color: var(--text-secondary);
}

.resource-value {
  font-size: 20px;
  font-weight: 700;
}

.resource-detail {
  margin-top: 12px;
  font-size: 12px;
  color: var(--text-secondary);
}

.action-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.action-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.action-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-content {
  flex: 1;
}

.action-content h3 {
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 4px 0;
  color: var(--text-primary);
}

.action-content p {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0;
}

.danger-section {
  border-top: 2px dashed var(--el-color-danger-light-5);
  padding-top: 32px;
}

.danger-card {
  background: var(--el-color-danger-light-9);
  border: 1px solid var(--el-color-danger-light-5);
  border-radius: 12px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.danger-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.danger-content {
  flex: 1;
}

.danger-content h3 {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #f56c6c;
}

.danger-description {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.6;
}

.btn-primary,
.btn-secondary,
.btn-danger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-primary {
  background: var(--el-color-primary);
  color: white;
}

.btn-primary:hover {
  background: var(--el-color-primary-dark-2);
}

.btn-secondary {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border-color);
}

.btn-secondary:hover {
  background: var(--border-color);
}

.btn-danger {
  background: #f56c6c;
  color: white;
}

.btn-danger:hover {
  background: #f78989;
}

.btn-primary:disabled,
.btn-secondary:disabled,
.btn-danger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-text {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
  background: transparent;
  color: var(--el-color-primary);
  margin-left: auto;
}

.btn-text:hover {
  background: var(--el-color-primary-light-9);
}

.stat-icon.red {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}

.stat-icon.orange {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
}

.status-codes {
  margin-top: 16px;
  padding: 16px;
  background: var(--bg-secondary);
  border-radius: 8px;
}

.status-codes h4 {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 12px 0;
  color: var(--text-secondary);
}

.status-code-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.status-code-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: var(--bg-tertiary);
  border-radius: 4px;
  font-size: 13px;
}

.status-code {
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 3px;
}

.status-code.success {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}

.status-code.redirect {
  background: var(--el-color-info-light-9);
  color: var(--el-color-info);
}

.status-code.warning {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
}

.status-code.error {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}

.status-code.default {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.status-count {
  color: var(--text-secondary);
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .resource-grid {
    grid-template-columns: 1fr;
  }

  .action-cards {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .danger-card {
    flex-direction: column;
    text-align: center;
  }
}
</style>
