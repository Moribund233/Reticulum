/**
 * 应用配置文件
 * 从环境变量读取配置
 */

export const config = {
  /**
   * API 基础 URL
   * 开发环境通过 Vite 代理转发，生产环境为实际后端地址
   */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '',

  /**
   * API 路径前缀
   * 所有 API 请求会自动添加此前缀
   */
  apiPrefix: '/api',

  /**
   * 应用标题
   */
  appTitle: import.meta.env.VITE_APP_TITLE || 'Reticulum Blog',

  /**
   * 应用描述
   */
  appDescription: import.meta.env.VITE_APP_DESCRIPTION || 'A modern blog built with Vue 3 and Fastify',

  /**
   * 是否开发环境
   */
  isDev: import.meta.env.DEV,

  /**
   * 是否生产环境
   */
  isProd: import.meta.env.PROD,

  /**
   * 当前模式
   */
  mode: import.meta.env.MODE,
} as const

export default config
