# Reticulum 博客开发路线图

## 项目概述
- **项目名称**: Reticulum Blog
- **技术栈**: Vue3 + Fastify + TypeScript
- **开发模式**: 渐进式迭代开发
- **当前状态**: 阶段4进行中 (75% 完成)

---

## 技术架构

### 前端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| Vue 3 | ^3.4.x | 前端框架 |
| TypeScript | ^5.x | 类型系统 |
| Element Plus | ^2.x | UI 组件库 |
| @element-plus/icons-vue | ^2.x | 图标库 |
| Vue Router | ^4.x | 路由管理 |
| Pinia | ^2.x | 状态管理 |
| Axios | ^1.x | HTTP 客户端 |
| markdown-it | ^14.x | Markdown 渲染 |
| highlight.js | ^11.x | 代码高亮 |

### 后端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| Fastify | ^5.x | Web 框架 |
| TypeScript | ^5.x | 类型系统 |
| @libsql/client | ^0.x | SQLite 客户端 |
| @fastify/jwt | ^9.x | JWT 认证 |
| @fastify/cors | ^10.x | 跨域支持 |
| @fastify/swagger | ^9.x | API 文档 |
| @fastify/compress | ^8.x | 响应压缩 |

### 数据库设计
```sql
// 核心模型
- Post (文章)
- Category (分类)
- Tag (标签)
- User (用户)
- Comment (评论)
```

---

## 第一阶段：基础架构搭建 (MVP) ✅
**目标**: 建立可运行的基础框架，实现核心数据流

### 1.1 后端基础架构
- [x] 数据库设计与连接 (SQLite @libsql/client)
  - [x] 设计数据库 Schema (Post, Category, Tag, User, Comment)
  - [x] 配置 @libsql/client 客户端
  - [x] 创建 SQL 表结构文件 (schema.sql)
  - [x] 编写 Seed 数据文件 (seed.sql)
- [x] 核心 API 实现
  - [x] GET /api/posts - 文章列表 (分页)
  - [x] GET /api/posts/:slug - 文章详情
  - [x] GET /api/categories - 分类列表
  - [x] GET /api/tags - 标签列表
  - [x] GET /api/posts/featured - 推荐文章
- [x] Markdown 渲染服务 (markdown-it)
  - [x] 配置 markdown-it 插件
  - [x] 代码高亮集成 (highlight.js)
  - [x] 文章 TOC 生成
- [x] 错误处理与日志系统
- [x] 环境配置管理

### 1.2 前端基础架构
- [x] 项目结构规范化
  ```
  src/
  ├── api/           # API 请求
  ├── assets/        # 静态资源
  ├── components/    # 公共组件
  ├── composables/   # 组合式函数
  ├── router/        # 路由配置
  ├── stores/        # Pinia 状态
  ├── styles/        # 全局样式
  ├── types/         # 类型定义
  ├── utils/         # 工具函数
  └── views/         # 页面视图
  ```
- [x] Element Plus 集成
  - [x] 自动导入配置 (unplugin-vue-components)
  - [x] 主题定制 (CSS Variables)
  - [x] 图标库配置 (@element-plus/icons-vue)
- [x] HTTP 客户端封装 (Axios)
  - [x] 请求/响应拦截器
  - [x] 错误处理
  - [x] 类型定义
- [x] Markdown 渲染组件
  - [x] markdown-it 配置
  - [x] 代码高亮样式
  - [x] 图片懒加载

### 1.3 基础页面实现
- [x] 首页 - 文章列表展示
- [x] 文章详情页 - Markdown 渲染 + TOC
- [x] 分类/标签筛选页

**里程碑**: 可浏览基础博客内容 ✅

---

## 第二阶段：核心功能完善 🚧
**目标**: 实现博客的完整阅读体验

### 2.1 后端功能扩展
- [x] 文章搜索功能 (SQLite LIKE 查询)
  - [x] 搜索 API 实现 (/api/posts/search)
  - [x] 支持标题、摘要、内容搜索
- [x] 文章统计 (阅读量、点赞)
  - [x] 浏览量自动递增
  - [x] 点赞功能 API (/api/posts/:slug/like)
- [x] RSS 订阅生成
  - [x] RSS 2.0 格式生成
  - [x] /rss.xml 路由
- [x] 图片上传与存储 (本地)
  - [x] 单文件/批量上传 API
  - [x] 文件类型和大小验证
  - [x] 静态文件服务

### 2.2 前端功能扩展
- [x] 文章搜索组件
  - [x] 搜索页面 (/search)
  - [x] 搜索结果展示
  - [x] 导航栏搜索集成
- [x] 评论系统 (自建简单版)
  - [x] 评论 CRUD API
  - [x] 评论审核机制
  - [x] 评论嵌套回复
- [x] 代码高亮优化 (highlight.js 主题)
  - [x] 使用 github-dark 主题
  - [x] 暗色模式代码块样式
- [x] 文章目录导航 (TOC 悬浮)
- [x] 响应式布局优化
- [x] 暗色模式支持 (Element Plus Dark)
  - [x] useTheme 组合式函数
  - [x] light/dark/auto 三种模式
  - [x] 系统主题自动跟随

### 2.3 用户体验优化
- [x] 加载状态与骨架屏
- [x] 错误页面 (404, 500)
  - [x] 404 页面未找到
  - [x] 500 服务器错误
- [x] 页面过渡动画
  - [x] Vue Transition 页面切换动画
- [x] SEO 优化 (@vueuse/head)
  - [x] 基础 Meta 标签
  - [x] Open Graph 标签
  - [x] Twitter Card 标签
  - [x] 文章结构化数据

**里程碑**: 完整的博客阅读体验 ✅

---

## 第三阶段：管理后台 ✅
**目标**: 实现内容管理功能

### 3.1 用户认证系统
- [x] JWT 认证实现 (@fastify/jwt)
- [x] 登录/登出功能
- [x] 权限控制 (简单 RBAC)

### 3.2 管理后台开发
- [x] 登录页 (Element Plus Form)
- [x] 仪表盘 (统计数据展示)
- [x] 文章管理
  - [x] 文章列表 (CRUD + 分页)
  - [x] Markdown 编辑器 (自建分屏编辑器)
  - [x] 草稿自动保存 (localStorage)
- [x] 分类管理
- [x] 标签管理

### 3.3 数据持久化
- [x] 数据库备份脚本 (server/scripts/backup.ts)
- [x] 数据导出 (JSON/Markdown)
  - [x] 后端导出 API (/api/admin/export)
  - [x] 前端导出界面 (ExportView.vue)

**里程碑**: 可独立管理博客内容 ✅

---

## 第四阶段：高级功能 🚧
**目标**: 增强博客的交互性和性能

### 4.1 性能优化
- [x] 前端性能优化
  - [x] 路由懒加载 (Vue Router dynamic import)
  - [x] 图片懒加载 (IntersectionObserver)
    - [x] useLazyImage composable
    - [x] LazyImage 组件
  - [x] 组件按需加载 (Element Plus unplugin-vue-components)
  - [ ] Pinia 数据持久化 (pinia-plugin-persistedstate)
- [x] 后端性能优化
  - [x] 数据库索引优化 (schema.sql)
  - [ ] API 响应缓存 (Redis/Memory)
  - [x] 响应压缩 (@fastify/compress)

### 4.2 高级功能
- [ ] 文章系列/专题
  - [ ] 数据库表设计 (series)
  - [ ] 系列管理 API
  - [ ] 前端系列展示
- [x] 相关文章推荐
  - [x] 后端 findRelated 算法 (基于分类和标签)
  - [x] API 接口 (/api/posts/:slug/related)
  - [x] RelatedPosts 组件
- [x] 阅读进度保存 (localStorage)
  - [x] useReadingProgress composable
  - [x] ReadingProgress 进度条组件
- [x] 分享功能 (Web Share API)
  - [x] useShare composable
  - [x] ShareButton 组件
  - [x] 支持复制链接、二维码、社交平台
- [ ] PWA 支持 (vite-plugin-pwa)
  - [ ] Service Worker
  - [ ] 离线访问
  - [ ] 添加到主屏幕

### 4.3 分析与监控
- [ ] 访问统计 (自研简单版)
- [ ] 错误监控 (Sentry)
- [ ] 性能监控

**里程碑**: 生产环境可用 🚧

---

## 第五阶段：部署与运维 ⏳
**目标**: 稳定运行与持续交付

### 5.1 容器化
- [ ] Dockerfile 配置
  - [ ] 前端构建镜像 (Node.js + Vite)
  - [ ] 后端运行镜像 (支持 @libsql/client)
- [ ] Docker Compose 编排
  - [ ] 服务编排
  - [ ] 数据卷挂载 (SQLite 持久化)
- [ ] 多环境配置 (.env.dev / .env.prod)

### 5.2 CI/CD
- [ ] GitHub Actions 工作流
  - [ ] 代码检查 (ESLint + TypeScript)
  - [ ] 自动化测试
  - [ ] 自动构建镜像
  - [ ] 自动部署

### 5.3 生产部署
- [ ] 服务器选型 (轻量级 VPS)
- [ ] Nginx 反向代理配置
- [ ] SSL 证书 (Let's Encrypt)
- [ ] 域名解析

### 5.4 运维监控
- [ ] 日志收集 (结构化日志)
- [ ] 健康检查端点 (/health)
- [ ] 数据库自动备份脚本 (定时任务)

**里程碑**: 正式上线运营 ⏳

---

## 第六阶段：扩展与生态 ⏳
**目标**: 打造博客生态系统

### 6.1 多平台支持 (可选)
- [ ] 移动端适配优化
- [ ] 小程序版本 (UniApp)

### 6.2 第三方集成
- [ ] 评论系统 (Twikoo)
- [ ] 搜索服务 (Algolia / Meilisearch)
- [ ] 图床集成 (S3/MinIO)
- [ ] CDN 加速

### 6.3 主题与插件
- [ ] 多主题切换系统
- [ ] 插件机制设计

---

## 当前开发进度

### � 整体完成度: 75%

| 阶段 | 状态 | 完成度 | 关键成果 |
|------|------|--------|----------|
| **阶段1: 基础架构** | ✅ 完成 | 100% | 可浏览博客内容 |
| **阶段2: 核心功能** | 🚧 进行中 | 85% | 搜索、统计、RSS |
| **阶段3: 管理后台** | ✅ 完成 | 100% | 完整 CRUD 功能 |
| **阶段4: 高级功能** | 🚧 进行中 | 75% | 性能优化、分享、推荐 |
| **阶段5: 部署运维** | ⏳ 未开始 | 0% | - |
| **阶段6: 扩展生态** | ⏳ 未开始 | 0% | - |

### 🔥 当前优先级任务

#### 高优先级
- [ ] 评论系统 (自建简单版)
- [ ] 图片上传与存储
- [ ] 错误页面 (404, 500)

#### 中优先级
- [ ] 文章系列/专题功能
- [ ] API 响应缓存
- [ ] SEO 优化 (vue-meta)

#### 低优先级
- [ ] PWA 支持
- [ ] 页面过渡动画
- [ ] Pinia 数据持久化

---

## 技术决策记录

### 已确定 ✅
- **前端框架**: Vue 3.4+ + TypeScript 5+
- **UI 组件库**: Element Plus 2.x + @element-plus/icons-vue
- **Markdown 渲染**: markdown-it 14.x + highlight.js 11.x
- **后端框架**: Fastify 5.x + TypeScript 5+
- **数据库**: SQLite (@libsql/client) - 开发/生产统一，Docker 友好
- **图片懒加载**: IntersectionObserver API (原生，无需额外依赖)
- **分享功能**: Web Share API + 降级方案

### 待决策 ⏳
- [ ] 评论系统方案 (自建简单版 vs Twikoo)
- [ ] 部署平台 (轻量级 VPS vs Serverless)
- [ ] 图床方案 (本地存储 vs S3/MinIO)
- [ ] API 缓存方案 (Redis vs Node.js Memory Cache)

---

## 最近更新记录

### 2026-05-10
- ✅ 完成阶段4性能优化
  - 图片懒加载 (IntersectionObserver)
  - 响应压缩 (@fastify/compress)
  - 数据库索引优化
- ✅ 完成相关文章推荐功能
- ✅ 完成阅读进度保存功能
- ✅ 完成分享功能 (Web Share API)

### 2026-05-09
- ✅ 完成阶段3管理后台
  - 数据库备份脚本
  - 数据导出功能 (JSON/Markdown)

---

## 快速导航

### 核心组件
- [MarkdownRenderer](file:///ui/src/components/MarkdownRenderer.vue) - Markdown 渲染
- [PostEditor](file:///ui/src/components/PostEditor.vue) - 文章编辑器
- [LazyImage](file:///ui/src/components/LazyImage.vue) - 懒加载图片
- [RelatedPosts](file:///ui/src/components/RelatedPosts.vue) - 相关文章
- [ShareButton](file:///ui/src/components/ShareButton.vue) - 分享按钮

### 组合式函数
- [useLazyImage](file:///ui/src/composables/useLazyImage.ts) - 图片懒加载
- [useReadingProgress](file:///ui/src/composables/useReadingProgress.ts) - 阅读进度
- [useShare](file:///ui/src/composables/useShare.ts) - 分享功能
- [useTheme](file:///ui/src/composables/useTheme.ts) - 主题切换

### API 路由
- [Posts API](file:///server/src/routes/posts/index.ts) - 文章相关
- [Admin API](file:///server/src/routes/admin/index.ts) - 管理后台
- [Export API](file:///server/src/routes/admin/export.ts) - 数据导出

### 数据库
- [Schema](file:///server/src/db/schema.sql) - 表结构定义
- [Posts Repository](file:///server/src/db/repositories/posts.ts) - 文章数据操作
