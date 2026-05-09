import request from '@/utils/request'
import type { ApiResponse, BackendApiResponse, User, LoginResponse } from '@/types'

/**
 * 用户登录
 * @param usernameOrEmail 用户名或邮箱
 * @param password 密码
 * @returns 登录响应
 */
export function login(
  usernameOrEmail: string,
  password: string
): Promise<BackendApiResponse<LoginResponse>> {
  return request.post('/auth/login', { usernameOrEmail, password })
}

/**
 * 获取当前用户信息
 * @returns 当前用户
 */
export function getCurrentUser(): Promise<BackendApiResponse<User>> {
  return request.get('/auth/me')
}

/**
 * 修改密码
 * @param oldPassword 旧密码
 * @param newPassword 新密码
 * @returns 修改结果
 */
export function changePassword(
  oldPassword: string,
  newPassword: string
): Promise<BackendApiResponse<null>> {
  return request.post('/auth/change-password', { oldPassword, newPassword })
}
