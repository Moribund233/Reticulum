/**
 * 应用配置文件
 * 从环境变量读取配置
 */

export const config = {
  /**
   * API 基础 URL
   */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',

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
