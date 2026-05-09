# Reticulum 博客开发路线图

## 项目概述
- **项目名称**: Reticulum Blog
- **技术栈**: Vue3 + Fastify + TypeScript
- **开发模式**: 渐进式迭代开发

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
| Prisma | ^6.x | ORM 框架 |
| @libsql/client | ^0.x | SQLite 客户端 |
| @fastify/jwt | ^9.x | JWT 认证 |
| @fastify/cors | ^10.x | 跨域支持 |
| @fastify/swagger | ^9.x | API 文档 |

### 数据库设计
```prisma
// 核心模型
- Post (文章)
- Category (分类)
- Tag (标签)
- User (用户)
- Comment (评论)
```

---

## 第一阶段：基础架构搭建 (MVP)
**目标**: 建立可运行的基础框架，实现核心数据流

### 1.1 后端基础架构
- [ ] 数据库设计与连接 (Prisma + SQLite @libsql/client)
  - [ ] 设计 Prisma Schema (Post, Category, Tag, User)
  - [ ] 配置 Prisma ORM + @libsql/client
  - [ ] 创建数据库迁移
  - [ ] 编写 Seed 数据
- [ ] 核心 API 实现
  - [ ] GET /api/posts - 文章列表 (分页)
  - [ ] GET /api/posts/:slug - 文章详情
  - [ ] GET /api/categories - 分类列表
  - [ ] GET /api/tags - 标签列表
  - [ ] GET /api/posts/featured - 推荐文章
- [ ] Markdown 渲染服务 (markdown-it)
  - [ ] 配置 markdown-it 插件
  - [ ] 代码高亮集成 (highlight.js)
  - [ ] 文章 TOC 生成
- [ ] 错误处理与日志系统
- [ ] 环境配置管理

### 1.2 前端基础架构
- [ ] 项目结构规范化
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
- [ ] Element Plus 集成
  - [ ] 自动导入配置 (unplugin-vue-components)
  - [ ] 主题定制 (CSS Variables)
  - [ ] 图标库配置 (@element-plus/icons-vue)
- [ ] HTTP 客户端封装 (Axios)
  - [ ] 请求/响应拦截器
  - [ ] 错误处理
  - [ ] 类型定义
- [ ] Markdown 渲染组件
  - [ ] markdown-it 配置
  - [ ] 代码高亮样式
  - [ ] 图片懒加载

### 1.3 基础页面实现
- [ ] 首页 - 文章列表展示
- [ ] 文章详情页 - Markdown 渲染 + TOC
- [ ] 分类/标签筛选页

**里程碑**: 可浏览基础博客内容

---

## 第二阶段：核心功能完善
**目标**: 实现博客的完整阅读体验

### 2.1 后端功能扩展
- [ ] 文章搜索功能 (SQLite FTS)
- [ ] 分页与排序优化
- [ ] 文章统计 (阅读量、点赞)
- [ ] RSS 订阅生成
- [ ] 图片上传与存储 (本地)

### 2.2 前端功能扩展
- [ ] 文章搜索组件
- [ ] 评论系统 (自建简单版)
- [ ] 代码高亮优化 (highlight.js 主题)
- [ ] 文章目录导航 (TOC 悬浮)
- [ ] 响应式布局优化
- [ ] 暗色模式支持 (Element Plus Dark)

### 2.3 用户体验优化
- [ ] 加载状态与骨架屏
- [ ] 错误页面 (404, 500)
- [ ] 页面过渡动画
- [ ] SEO 优化 (vue-meta)

**里程碑**: 完整的博客阅读体验

---

## 第三阶段：管理后台
**目标**: 实现内容管理功能

### 3.1 用户认证系统
- [ ] JWT 认证实现 (@fastify/jwt)
- [ ] 登录/登出功能
- [ ] 权限控制 (简单 RBAC)

### 3.2 管理后台开发
- [ ] 登录页
- [ ] 仪表盘 (统计数据)
- [ ] 文章管理
  - [ ] 文章列表 (CRUD)
  - [ ] Markdown 编辑器 (v-md-editor)
  - [ ] 草稿保存
- [ ] 分类管理
- [ ] 标签管理

### 3.3 数据持久化
- [ ] 数据库备份脚本
- [ ] 数据导出 (JSON/Markdown)

**里程碑**: 可独立管理博客内容

---

## 第四阶段：高级功能
**目标**: 增强博客的交互性和性能

### 1.3 基础页面实现
- [ ] 首页 - 文章列表展示
- [ ] 文章详情页 -  Markdown 渲染
- [ ] 分类/标签筛选页

**里程碑**: 可浏览基础博客内容

---

## 第二阶段：核心功能完善
**目标**: 实现博客的完整阅读体验

### 2.1 后端功能扩展
- [ ] 文章搜索功能 (全文检索)
- [ ] 分页与排序优化
- [ ] 文章统计 (阅读量、点赞)
- [ ] RSS 订阅生成
- [ ] 图片上传与存储 (本地/云存储)

### 2.2 前端功能扩展
- [ ] 文章搜索组件
- [ ] 评论系统 (接入第三方或自建)
- [ ] 代码高亮 (Prism.js / Shiki)
- [ ] 文章目录导航 (TOC)
- [ ] 响应式布局优化
- [ ] 暗色模式支持

### 2.3 用户体验优化
- [ ] 加载状态与骨架屏
- [ ] 错误页面 (404, 500)
- [ ] 页面过渡动画
- [ ] SEO 优化 (meta 标签、结构化数据)

**里程碑**: 完整的博客阅读体验

---

## 第三阶段：管理后台
**目标**: 实现内容管理功能

### 3.1 用户认证系统
- [ ] JWT 认证实现 (@fastify/jwt)
- [ ] 登录/登出功能
- [ ] 权限控制 (简单 RBAC)

### 3.2 管理后台开发
- [ ] 登录页 (Element Plus Form)
- [ ] 仪表盘 (统计数据展示)
- [ ] 文章管理
  - [ ] 文章列表 (CRUD + 分页)
  - [ ] Markdown 编辑器 (@kangc/v-md-editor)
  - [ ] 草稿自动保存
- [ ] 分类管理
- [ ] 标签管理

### 3.3 数据持久化
- [ ] 数据库备份脚本
- [ ] 数据导出 (JSON/Markdown)

**里程碑**: 可独立管理博客内容

---

## 第四阶段：高级功能
**目标**: 增强博客的交互性和性能

### 4.1 性能优化
- [ ] 前端性能优化
  - [ ] 路由懒加载
  - [ ] 图片懒加载 (vue-lazyload)
  - [ ] 组件按需加载
  - [ ] Pinia 数据持久化 (pinia-plugin-persistedstate)
- [ ] 后端性能优化
  - [ ] 数据库索引优化
  - [ ] API 响应缓存
  - [ ] 响应压缩 (@fastify/compress)

### 4.2 高级功能
- [ ] 文章系列/专题
- [ ] 相关文章推荐
- [ ] 阅读进度保存 (localStorage)
- [ ] 分享功能 (Web Share API)
- [ ] PWA 支持 (vite-plugin-pwa)

### 4.3 分析与监控
- [ ] 访问统计 (自研简单版)
- [ ] 错误监控 (Sentry)
- [ ] 性能监控

**里程碑**: 生产环境可用

---

## 第五阶段：部署与运维
**目标**: 稳定运行与持续交付

### 5.1 容器化
- [ ] Dockerfile 配置
  - [ ] 前端构建镜像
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
- [ ] 健康检查端点
- [ ] 数据库自动备份脚本

**里程碑**: 正式上线运营

---

## 第六阶段：扩展与生态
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

## 当前阶段任务

### 🔥 第一阶段任务分解

#### Week 1: 数据库与后端基础
| 任务 | 优先级 | 预估工时 | 技术点 |
|------|--------|----------|--------|
| 设计数据库模型 | P0 | 4h | Prisma Schema |
| 配置 Prisma + @libsql/client | P0 | 2h | SQLite 连接 |
| 创建数据库迁移 | P0 | 2h | Prisma Migrate |
| 编写 Seed 数据 | P1 | 2h | 模拟博客数据 |
| 实现基础 CRUD API | P0 | 8h | Fastify + Prisma |
| Markdown 渲染服务 | P1 | 4h | markdown-it + highlight.js |
| API 测试与文档 | P1 | 2h | Swagger |

#### Week 2: 前端基础与页面
| 任务 | 优先级 | 预估工时 | 技术点 |
|------|--------|----------|--------|
| 项目结构整理 | P0 | 2h | 目录规范 |
| Element Plus 集成 | P0 | 2h | 自动导入 + 图标 |
| 主题样式定制 | P0 | 2h | CSS Variables |
| HTTP 客户端封装 | P0 | 2h | Axios + 拦截器 |
| Markdown 渲染组件 | P0 | 4h | markdown-it + 高亮 |
| 首页文章列表 | P0 | 4h | 列表 + 分页 |
| 文章详情页 | P0 | 4h | 渲染 + TOC |
| 分类/标签页 | P1 | 2h | 筛选展示 |

---

## 技术决策记录

### 已确定
- **前端框架**: Vue 3.4+ + TypeScript 5+
- **UI 组件库**: Element Plus 2.x + @element-plus/icons-vue
- **Markdown 渲染**: markdown-it 14.x + highlight.js 11.x
- **后端框架**: Fastify 5.x + TypeScript 5+
- **ORM**: Prisma 6.x + @libsql/client (SQLite)
- **数据库**: SQLite (开发/生产统一，Docker 友好)

### 待决策
- [ ] 评论系统方案 (自建简单版 vs Twikoo)
- [ ] 部署平台 (轻量级 VPS vs Serverless)
- [ ] 图床方案 (本地存储 vs S3/MinIO)

---

## 开发规范

### 代码规范
- ESLint + Prettier 统一代码风格
- 提交信息遵循 Conventional Commits
- 分支管理: main / develop / feature/*

### 文档规范
- API 文档: Swagger/OpenAPI
- 组件文档: Storybook (可选)
- 更新日志: CHANGELOG.md

---

## 风险与应对

| 风险 | 影响 | 应对策略 |
|------|------|----------|
| 时间不足 | 进度延迟 | 优先保证 MVP，功能可裁剪 |
| 技术选型失误 | 重构成本 | 第一阶段充分验证技术方案 |
| 性能瓶颈 | 用户体验差 | 第四阶段专注性能优化 |

---

*最后更新: 2025-01-09*
