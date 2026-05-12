import request from '@/utils/request'
import type { BackendApiResponse } from '@/types'

/**
 * 系统状态接口
 */
export interface SystemStatus {
  uptime: number
  nodeVersion: string
  environment: string
  appVersion: string
  platform: string
  cpu: {
    loadavg: number[]
    cores: number
  }
  memory: {
    used: number
    total: number
    percentage: number
    rss: number
    heapUsed: number
    heapTotal: number
  }
  database: {
    size: number
    path: string
  }
}

/**
 * 请求统计接口
 */
export interface SystemStats {
  totalRequests: number
  totalPageViews: number
  avgResponseTime: number
  errorCount: number
  warnCount: number
  infoCount: number
  statusCodes: Record<number, number>
}

/**
 * 导出结果接口
 */
export interface ExportResult {
  downloadUrl: string
  filename: string
  size?: number
}

/**
 * 获取系统状态
 * @returns 系统状态信息
 */
export function getSystemStatus(): Promise<BackendApiResponse<SystemStatus>> {
  return request.get('/admin/system/status')
}

/**
 * 获取请求统计
 * @returns 请求统计数据
 */
export function getSystemStats(): Promise<BackendApiResponse<SystemStats>> {
  return request.get('/admin/system/request-stats')
}

/**
 * 导出数据库
 * @returns 导出结果
 */
export function exportDatabase(): Promise<BackendApiResponse<ExportResult>> {
  return request.get('/admin/system/export-db')
}

/**
 * 导出 SQL 文件
 * @returns 导出结果
 */
export function exportSQL(): Promise<BackendApiResponse<ExportResult>> {
  return request.get('/admin/system/export-sql')
}

/**
 * 重置数据库（危险操作）
 * @param confirm 确认重置
 * @returns 重置结果
 */
export function resetDatabase(confirm: boolean): Promise<BackendApiResponse<null>> {
  return request.post('/admin/system/reset-db', { confirm })
}

/**
 * 重置请求统计数据
 * @returns 重置结果
 */
export function resetRequestStats(): Promise<BackendApiResponse<null>> {
  return request.post('/admin/system/reset-stats')
}

/**
 * 格式化字节大小
 * @param bytes 字节数
 * @returns 格式化后的字符串
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * 格式化运行时间
 * @param seconds 秒数
 * @returns 格式化后的字符串
 */
export function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)

  const parts = []
  if (days > 0) parts.push(`${days}天`)
  if (hours > 0) parts.push(`${hours}小时`)
  if (minutes > 0) parts.push(`${minutes}分钟`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}秒`)

  return parts.join(' ')
}

/**
 * 获取内存使用率颜色
 * @param percentage 百分比
 * @returns 颜色类型
 */
export function getMemoryColor(percentage: number): string {
  if (percentage < 60) return '#67c23a' // 绿色
  if (percentage < 80) return '#e6a23c' // 黄色
  return '#f56c6c' // 红色
}
