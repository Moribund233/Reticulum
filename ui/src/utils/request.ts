import axios, { AxiosError, type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'
import { config } from '@/config'

/**
 * 创建 axios 实例
 * baseURL = apiBaseUrl + apiPrefix
 */
const request: AxiosInstance = axios.create({
  baseURL: `${config.apiBaseUrl}${config.apiPrefix}`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * 请求拦截器
 */
request.interceptors.request.use(
  (config) => {
    // 从 localStorage 读取 token（与 pinia-plugin-persistedstate 一致）
    const persisted = localStorage.getItem('auth')
    if (persisted) {
      try {
        const { token } = JSON.parse(persisted)
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
      } catch {
        // 解析失败时忽略
      }
    }
    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

/**
 * 响应拦截器
 */
request.interceptors.response.use(
  (response: AxiosResponse) => {
    return response.data
  },
  (error: AxiosError) => {
    const responseData = error.response?.data as { message?: string } | undefined
    const message = responseData?.message || error.message || '请求失败'
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

/**
 * GET 请求
 * @param url - 请求地址
 * @param config - 请求配置
 * @returns Promise<T>
 */
export function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  // 如果配置了 responseType 为 blob，返回原始响应
  if (config?.responseType === 'blob') {
    let token: string | null = null
    try {
      const persisted = localStorage.getItem('auth')
      if (persisted) token = JSON.parse(persisted).token
    } catch { /* ignore */ }
    const headers: Record<string, string> = { ...config.headers as Record<string, string> }
    if (token) headers.Authorization = `Bearer ${token}`
    return axios.get(config.baseURL || request.defaults.baseURL + url, {
      ...config,
      headers
    }).then(res => res.data as T)
  }
  return request.get(url, config) as Promise<T>
}

/**
 * POST 请求
 * @param url - 请求地址
 * @param data - 请求数据
 * @param config - 请求配置
 * @returns Promise<T>
 */
export function post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return request.post(url, data, config) as Promise<T>
}

/**
 * PUT 请求
 * @param url - 请求地址
 * @param data - 请求数据
 * @param config - 请求配置
 * @returns Promise<T>
 */
export function put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return request.put(url, data, config) as Promise<T>
}

/**
 * DELETE 请求
 * @param url - 请求地址
 * @param config - 请求配置
 * @returns Promise<T>
 */
export function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return request.delete(url, config) as Promise<T>
}

export default request
