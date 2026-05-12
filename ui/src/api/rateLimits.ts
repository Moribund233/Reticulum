import request from '@/utils/request'
import type { BackendApiResponse } from '@/types'

/**
 * 登录频率限制记录接口
 */
export interface LoginRateLimit {
  ipAddress: string
  failedAttempts: number
  lockedUntil?: string
  lastAttemptAt: string
  createdAt: string
  updatedAt: string
}

/**
 * 分页信息结构
 */
export interface PaginationInfo {
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

/**
 * 登录频率限制列表响应（后端直接返回 data 和 pagination 在根级别）
 */
export interface RateLimitsListResponse extends BackendApiResponse<LoginRateLimit[]> {
  pagination: PaginationInfo
}

/**
 * 获取登录频率限制列表
 * @param page 页码
 * @param pageSize 每页数量
 * @returns 登录频率限制列表
 */
export function getRateLimits(page: number = 1, pageSize: number = 20): Promise<RateLimitsListResponse> {
  return request.get('/admin/login-rate-limits', { params: { page, pageSize } })
}

/**
 * 解锁指定 IP
 * @param ip IP 地址
 * @returns 解锁结果
 */
export function unlockIP(ip: string): Promise<BackendApiResponse<null>> {
  return request.delete(`/admin/login-rate-limits/${encodeURIComponent(ip)}`)
}

/**
 * 修改 IP 锁定时间
 * @param ip IP 地址
 * @param lockedUntil 锁定到期时间（ISO 8601 格式），null 表示解除锁定
 * @returns 更新结果
 */
export function updateLockTime(ip: string, lockedUntil: string | null): Promise<BackendApiResponse<{ ipAddress: string; lockedUntil: string | null }>> {
  return request.put(`/admin/login-rate-limits/${encodeURIComponent(ip)}/lock`, { lockedUntil })
}

/**
 * 清理过期的登录频率限制记录
 * @returns 清理结果
 */
export function cleanupExpiredRateLimits(): Promise<BackendApiResponse<{ deletedCount: number }>> {
  return request.post('/admin/login-rate-limits/cleanup')
}

/**
 * 格式化锁定剩余时间
 * @param lockedUntil 锁定到期时间
 * @returns 格式化后的时间字符串
 */
export function formatLockRemaining(lockedUntil: string): string {
  const lockedTime = new Date(lockedUntil).getTime()
  const now = Date.now()
  const remaining = lockedTime - now

  if (remaining <= 0) {
    return '已过期'
  }

  const minutes = Math.floor(remaining / 60000)
  const seconds = Math.floor((remaining % 60000) / 1000)

  if (minutes > 0) {
    return `${minutes}分${seconds}秒`
  }
  return `${seconds}秒`
}

/**
 * 检查 IP 是否被锁定
 * @param lockedUntil 锁定到期时间
 * @returns 是否被锁定
 */
export function isIPLocked(lockedUntil?: string): boolean {
  if (!lockedUntil) return false
  return new Date(lockedUntil).getTime() > Date.now()
}
