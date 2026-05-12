<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Unlock, Timer, Delete, Lock } from '@element-plus/icons-vue'
import {
  getRateLimits,
  unlockIP,
  updateLockTime,
  cleanupExpiredRateLimits,
  formatLockRemaining,
  isIPLocked,
  type LoginRateLimit
} from '@/api/rateLimits'

/**
 * 登录频率限制管理页面
 * 管理员可查看和管理被限制的 IP 地址
 */

// 加载状态
const loading = ref(false)
const cleanupLoading = ref(false)

// 数据列表
const rateLimits = ref<LoginRateLimit[]>([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 锁定时间编辑
const editDialogVisible = ref(false)
const editingIP = ref('')
const lockDuration = ref(15) // 默认15分钟

// 计算属性：统计信息
const stats = computed(() => {
  const locked = rateLimits.value.filter(r => isIPLocked(r.lockedUntil)).length
  const totalAttempts = rateLimits.value.reduce((sum, r) => sum + r.failedAttempts, 0)
  return {
    total: rateLimits.value.length,
    locked,
    unlocked: rateLimits.value.length - locked,
    totalAttempts
  }
})

// 计算属性：表格数据
const tableData = computed(() => {
  return rateLimits.value.map(item => ({
    ...item,
    isLocked: isIPLocked(item.lockedUntil),
    lockRemaining: item.lockedUntil ? formatLockRemaining(item.lockedUntil) : ''
  }))
})

/**
 * 加载登录频率限制列表
 */
async function loadRateLimits(page = 1) {
  loading.value = true
  try {
    const res = await getRateLimits(page, pageSize.value)
    if (res.success) {
      // 后端返回的数据结构: { data: [...], pagination: {...} }
      rateLimits.value = res.data || []
      total.value = res.pagination?.total || 0
      currentPage.value = res.pagination?.page || page
    } else {
      ElMessage.error(res.error || '获取数据失败')
    }
  } catch (error) {
    console.error('Load rate limits error:', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

/**
 * 处理页码变化
 */
function handlePageChange(page: number) {
  loadRateLimits(page)
}

/**
 * 解锁 IP
 */
async function handleUnlock(ip: string) {
  try {
    await ElMessageBox.confirm(
      `确定要解锁 IP ${ip} 吗？`,
      '确认解锁',
      {
        type: 'warning',
        confirmButtonText: '解锁',
        cancelButtonText: '取消'
      }
    )

    const res = await unlockIP(ip)
    if (res.success) {
      ElMessage.success('解锁成功')
      await loadRateLimits(currentPage.value)
    } else {
      ElMessage.error(res.message || '解锁失败')
    }
  } catch {
    // 取消操作
  }
}

/**
 * 打开编辑锁定时间对话框
 */
function openEditLockDialog(ip: string) {
  editingIP.value = ip
  lockDuration.value = 15
  editDialogVisible.value = true
}

/**
 * 保存锁定时间
 */
async function saveLockTime() {
  try {
    const lockedUntil = new Date(Date.now() + lockDuration.value * 60000).toISOString()
    const res = await updateLockTime(editingIP.value, lockedUntil)
    if (res.success) {
      ElMessage.success('锁定时间已更新')
      editDialogVisible.value = false
      await loadRateLimits(currentPage.value)
    } else {
      ElMessage.error(res.message || '更新失败')
    }
  } catch (error) {
    console.error('Update lock time error:', error)
    ElMessage.error('更新失败')
  }
}

/**
 * 解除锁定（设置 lockedUntil 为 null）
 */
async function handleRemoveLock(ip: string) {
  try {
    await ElMessageBox.confirm(
      `确定要解除 IP ${ip} 的锁定吗？`,
      '确认解除锁定',
      {
        type: 'warning',
        confirmButtonText: '解除锁定',
        cancelButtonText: '取消'
      }
    )

    const res = await updateLockTime(ip, null)
    if (res.success) {
      ElMessage.success('锁定已解除')
      await loadRateLimits(currentPage.value)
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch {
    // 取消操作
  }
}

/**
 * 清理过期记录
 */
async function handleCleanup() {
  try {
    await ElMessageBox.confirm(
      '确定要清理所有已过期的登录频率限制记录吗？',
      '确认清理',
      {
        type: 'warning',
        confirmButtonText: '清理',
        cancelButtonText: '取消'
      }
    )

    cleanupLoading.value = true
    const res = await cleanupExpiredRateLimits()
    if (res.success) {
      ElMessage.success(`已清理 ${res.data?.deletedCount || 0} 条过期记录`)
      await loadRateLimits(1)
    } else {
      ElMessage.error(res.message || '清理失败')
    }
  } catch {
    // 取消操作
  } finally {
    cleanupLoading.value = false
  }
}

/**
 * 刷新数据
 */
async function handleRefresh() {
  await loadRateLimits(currentPage.value)
  ElMessage.success('数据已刷新')
}

/**
 * 格式化日期时间
 */
function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

onMounted(() => {
  loadRateLimits()
})
</script>

<template>
  <div class="rate-limits-view">
    <!-- 页面标题 -->
    <header class="page-header">
      <div>
        <h1 class="page-title">登录频率限制</h1>
        <p class="page-subtitle">管理被限制的 IP 地址和登录失败记录</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary" :disabled="loading" @click="handleRefresh">
          <el-icon><Refresh /></el-icon>
          刷新
        </button>
        <button class="btn-secondary" :disabled="cleanupLoading" @click="handleCleanup">
          <el-icon v-if="cleanupLoading" class="is-loading"><Refresh /></el-icon>
          <el-icon v-else><Delete /></el-icon>
          清理过期
        </button>
      </div>
    </header>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon blue">
          <el-icon :size="24"><Lock /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.total }}</span>
          <span class="stat-label">总记录数</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">
          <el-icon :size="24"><Lock /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.locked }}</span>
          <span class="stat-label">已锁定</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">
          <el-icon :size="24"><Unlock /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.unlocked }}</span>
          <span class="stat-label">未锁定</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">
          <el-icon :size="24"><Timer /></el-icon>
        </div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalAttempts }}</span>
          <span class="stat-label">总失败次数</span>
        </div>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="table-container">
      <el-table
        v-loading="loading"
        :data="tableData"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="ipAddress" label="IP 地址" min-width="150" />
        <el-table-column prop="failedAttempts" label="失败次数" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.failedAttempts >= 5 ? 'danger' : row.failedAttempts >= 3 ? 'warning' : 'info'">
              {{ row.failedAttempts }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="isLocked" label="锁定状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.isLocked" type="danger">已锁定</el-tag>
            <el-tag v-else type="success">未锁定</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="lockRemaining" label="剩余锁定时间" min-width="150">
          <template #default="{ row }">
            <span v-if="row.isLocked" class="lock-remaining">{{ row.lockRemaining }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="lockedUntil" label="锁定到期时间" min-width="180">
          <template #default="{ row }">
            <span v-if="row.lockedUntil">{{ formatDateTime(row.lockedUntil) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="lastAttemptAt" label="最后尝试时间" min-width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.lastAttemptAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.isLocked"
              type="primary"
              size="small"
              @click="handleRemoveLock(row.ipAddress)"
            >
              <el-icon><Unlock /></el-icon>
              解除锁定
            </el-button>
            <el-button
              v-else
              type="warning"
              size="small"
              @click="openEditLockDialog(row.ipAddress)"
            >
              <el-icon><Lock /></el-icon>
              锁定
            </el-button>
            <el-button
              type="danger"
              size="small"
              @click="handleUnlock(row.ipAddress)"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="handlePageChange"
          @size-change="(size: number) => { pageSize = size; loadRateLimits(1) }"
        />
      </div>
    </div>

    <!-- 编辑锁定时间对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="设置锁定时间"
      width="400px"
    >
      <div class="lock-duration-form">
        <p>IP 地址: <strong>{{ editingIP }}</strong></p>
        <el-form label-position="top">
          <el-form-item label="锁定时长（分钟）">
            <el-slider v-model="lockDuration" :min="1" :max="1440" show-input />
          </el-form-item>
        </el-form>
        <p class="lock-duration-hint">
          锁定到期时间: {{ new Date(Date.now() + lockDuration * 60000).toLocaleString('zh-CN') }}
        </p>
      </div>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveLockTime">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.rate-limits-view {
  padding: 24px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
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

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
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

.stat-icon.red {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-icon.green {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-icon.purple {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.table-container {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

/* Element Plus 表格 dark 模式适配 */
:deep(.el-table) {
  background-color: transparent;
  --el-table-header-bg-color: var(--bg-tertiary);
  --el-table-row-hover-bg-color: var(--bg-tertiary);
  --el-table-border-color: var(--border-color);
}

:deep(.el-table__header) {
  background-color: var(--bg-tertiary);
}

:deep(.el-table__header th) {
  background-color: var(--bg-tertiary);
  color: var(--text-primary);
  font-weight: 600;
}

:deep(.el-table__body tr) {
  background-color: var(--bg-secondary);
}

:deep(.el-table__body td) {
  color: var(--text-primary);
}

:deep(.el-table--striped .el-table__body tr.el-table__row--striped) {
  background-color: var(--bg-tertiary);
}

:deep(.el-table--enable-row-hover .el-table__body tr:hover > td) {
  background-color: var(--bg-tertiary) !important;
}

:deep(.el-empty__description) {
  color: var(--text-secondary);
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.lock-remaining {
  color: var(--el-color-danger);
  font-weight: 500;
}

.text-muted {
  color: var(--text-secondary);
}

.lock-duration-form {
  padding: 20px 0;
}

.lock-duration-form p {
  margin: 0 0 20px 0;
  color: var(--text-secondary);
}

.lock-duration-hint {
  margin-top: 20px;
  padding: 12px;
  background: var(--el-color-primary-light-9);
  border-radius: 6px;
  font-size: 13px;
  color: var(--el-color-primary);
}

.btn-primary,
.btn-secondary {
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

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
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

  .header-actions {
    width: 100%;
  }
}
</style>
