# Reticulum 博客开发路线图

## 项目概述
- **项目名称**: Reticulum Blog
- **技术栈**: Vue3 + Fastify + TypeScript
- **开发模式**: 渐进式迭代开发
- **当前状态**: 阶段4B进行中 (40% 完成)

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
| uapi-sdk-typescript | ^0.1.x | UApi 服务 SDK（Bing 图片等） |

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
  - [x] Pinia 数据持久化 (pinia-plugin-persistedstate)
- [x] 后端性能优化
  - [x] 数据库索引优化 (schema.sql)
  - [x] API 响应缓存 (Memory Cache)
  - [x] 响应压缩 (@fastify/compress)

### 4.2 高级功能
- [x] 文章系列/专题
  - [x] 数据库表设计 (series + post_series)
  - [x] 系列管理 API (CRUD)
  - [x] 前端系列展示 (列表页 + 详情页)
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
- [x] PWA 支持 (vite-plugin-pwa)
  - [x] Service Worker
  - [x] 离线访问
  - [x] 添加到主屏幕

### 4.3 分析与监控
- [x] 访问统计 (自研简单版)
  - [x] 页面访问追踪 API
  - [x] 管理员仪表盘图表展示

**里程碑**: 生产环境可用 🚧

---

## 第四阶段B：视觉与体验增强 ⏳
**目标**: 丰富博客视觉表现力与管理能力

### 4B.1 全局背景系统 ✅
- [x] 背景类型: 图片背景 / 纯色背景
  - [x] **图片背景（默认）**: 可设置自定义背景图片 URL
    - 背景图片全屏覆盖，background-size: cover, background-attachment: fixed
    - 暗色遮罩层提升文字可读性（深色 0.5，浅色 0.3）
    - 图片背景支持 CSS blur 滤镜联动（`--bg-blur-amount` CSS 变量）
  - [x] **纯色背景**: 关闭图片背景后 fallback 到纯色（使用主题 CSS 变量 `--bg-primary`）
    - 图片 URL 无效（空值或加载失败）时自动降级到纯色背景
  - [x] 背景类型可切换（Image <-> Solid），关闭即回到纯色
- [x] **Bing 每日图片集成** (uapi-sdk-typescript)
  - [x] 使用 `uapi-sdk-typescript` 包获取 Bing 每日图片真实 URL
  - [x] 后端 API `/api/config/bing-image` 封装 SDK 调用
  - [x] 支持随机历史图片 (`random=true`)
  - [x] SDK 使用示例:
    ```typescript
    import { UapiClient } from 'uapi-sdk-typescript'
    const client = new UapiClient('https://uapis.cn')
    const response = await client.image.getImageBingDaily({ format: 'json', random: 'true' })
    // 返回: { url: string }
    ```
- [x] 后端数据库存储背景配置
  - [x] 在 `common_config` 表中增加字段或复用现有配置表
  - [x] 存储：backgroundImage URL、是否启用图片背景
  - [x] 管理员可设置/切换背景图片 URL
- [x] 配合图片管理系统
  - [x] 背景图片可从已上传图片中选择（复用 ImagePickerModal）
  - [x] URL 为空时自动切换到纯色背景

### 4B.2 背景透明度 & 模糊度调节 ✅
- [x] 前端 UI 面板（浮动按钮，点击弹出设置面板）
  - [x] 面板放置在导航栏，作为"页面设置"入口
  - [x] 面板包含：主题配色、透明度、背景模糊 三个区域
- [x] **透明度调节滑块 (0-100%)**
  - [x] 通过 CSS 变量 `--ui-transparency` 控制 UI 元素透明度
  - [x] `applyTransparency()` 将透明度值应用到 document.documentElement.style
  - [x] 设置项: `{ enabled: boolean, level: number }`，持久化到 localStorage
  - [x] 支持深色主题的基础透明度（旧博客 dark 的 baseTransparency: 0.3）
    - 实际透明度 = 用户设置值 × 主题基础透明度
  - [x] 重置按钮恢复默认（level=100, enabled=false）
- [x] **背景模糊调节滑块 (0-20px)**
  - [x] 通过 CSS 变量 `--bg-blur-amount` 控制全局背景模糊度
  - [x] `setBackgroundBlur(amount: number)`: 设置值并持久化
  - [x] 适用于图片背景和 CSS 背景（`backdrop-filter: blur(var(--bg-blur-amount))`）
  - [x] 重置按钮清除 CSS 变量

### 4B.3 图片管理 ✅
- [x] 数据库支持
  - [x] `uploaded_images` 表: id, filename, original_name, mime_type, size_bytes, url, post_id, created_at, updated_at
  - [x] `post_images` 关联表: 记录文章与图片的关联关系
  - [x] `image_url_history` 表: 外部图片URL及防盗链配置历史记录
  - [x] Repository 层: CRUD + 按文件名/ID 查询 + 孤立记录检测
    - `getOrphanRecords(filenames[])`: 数据库中存在的但文件系统中缺失的记录
    - `imageRecordExists(filename)`: 检查文件名是否已记录
    - `findOrphans()`: 获取未关联文章的图片列表
    - `updatePostId()`: 更新图片关联的文章ID
- [x] **图片上传 API 增强**
  - [x] POST /api/upload/image - 单文件上传（支持 postId 参数关联文章）
  - [x] POST /api/upload/images - 批量上传图片
  - [x] GET /api/upload/images - 获取已上传图片列表
  - [x] DELETE /api/upload/image/:filename - 删除图片（unlink 文件 + 删除数据库记录）
  - [x] GET /api/upload/orphans - 获取孤儿图片列表（未关联文章）
  - [x] DELETE /api/upload/orphans - 清理所有孤儿图片
  - [x] GET /api/upload/config - 获取上传配置
  - [x] POST /api/upload/sync - 手动触发文件系统与数据库同步
- [x] **上传服务层** (`uploadService.ts`)
  - [x] 文件类型验证（MIME 白名单，从数据库配置读取）
  - [x] 文件大小验证（可配置，默认 5MB）
  - [x] 加密安全的随机文件名（`crypto.randomBytes(16).toString('hex')`）
  - [x] 上传目录自动创建
  - [x] 图片记录写入数据库（支持 postId 关联）
  - [x] 文件系统 ↔ 数据库双向同步
- [x] **上传配置管理**
  - [x] `system_configs` 表: allowed_types, max_file_size_mb, default_image_url, image_base_url, enable_local_storage
  - [x] 配置带缓存（1分钟 TTL）
  - [x] 管理员可配置: allowedTypes、maxFileSizeMB、defaultImageUrl、imageBaseUrl、enableLocalStorage
  - [x] 启动时默认配置: JPEG/PNG/GIF/WebP, 5MB, bing 随机图, /uploads/images, 本地存储开启
- [x] **图片URL历史记录管理**
  - [x] `image_url_history` 表: id, image_url, proxy_url, is_proxy, final_url, created_at
  - [x] GET /api/admin/image-url-history - 获取所有历史记录
  - [x] POST /api/admin/image-url-history - 创建历史记录（相同final_url自动置顶）
  - [x] DELETE /api/admin/image-url-history/:id - 删除单条记录
  - [x] DELETE /api/admin/image-url-history - 清空所有记录
  - [x] 前端 API 封装: `getImageUrlHistory`, `createImageUrlHistory`, `deleteImageUrlHistory`, `clearImageUrlHistory`
- [x] **防盗链代理支持**
  - [x] 支持代理URL配置，解决外部图床防盗链问题
  - [x] 默认代理: `https://cdn.cdnjson.com/pic.html?url=`
  - [x] 最终URL计算: `isProxy ? proxyUrl + encodeURIComponent(imageUrl) : imageUrl`
- [x] **前端图片选择器** (ImagePickerModal)
  - [x] 模态弹窗，支持三个标签页: "已上传图片" / "URL 输入" / "本地上传"
  - [x] "已上传"标签页: 网格展示所有已上传图片，支持分页，点击选中
  - [x] "URL"标签页:
    - [x] 图片URL输入框
    - [x] 防盗链代理配置（复选框 + 代理URL输入）
    - [x] 最终URL实时预览
    - [x] 历史记录列表（从服务器加载，支持点击复用）
    - [x] 历史记录项显示代理状态标识
  - [x] "本地上传"标签页: 拖拽上传，自动刷新已上传列表
  - [x] 选中后 emit select 回调
- [x] **前端图片管理页面 (Admin)**
  - [x] 表格展示所有已上传图片（文件名、原始名、大小、类型、上传时间）
  - [x] 图片缩略图预览
  - [x] 删除功能
- [x] **上传配置管理界面**
  - [x] 允许的图片类型多选
  - [x] 最大文件大小滑块调节（1-100 MB）
  - [x] 默认图片 URL 输入 + 预览
  - [x] 图片基础 URL 输入
  - [x] 本地存储开关
  - [x] 保存/重置功能

**实现说明**: 采用"方案 A" - 轻量级图片关联方案
- 图片与文章通过 `post_id` 字段关联（非块级）
- 兼容现有 Markdown 编辑器架构
- 支持孤儿图片检测和清理
- 新建文章时图片无关联，编辑文章时自动关联
- **防盗链处理**: 通过代理URL绕过外部图床防盗链，配置自动保存到历史记录方便复用

### 4B.4 登录频率限制 ✅
- [x] 数据库支持
  - [x] `login_rate_limits` 表: ip_address, failed_attempts, locked_until, last_attempt_at, created_at, updated_at
  - [x] Repository 层: `getLoginRateLimit`, `upsertLoginFailure`, `resetLoginFailures`, `getRateLimits`, `updateRateLimitLockedUntil`, `cleanupExpiredRateLimits`
- [x] **后端中间件** (`rateLimit.ts`)
  - [x] IP 识别链: X-Forwarded-For → X-Real-IP → request.ip → socket.remoteAddress 逐级回退
  - [x] 最大失败次数: 5 次（可配置常量 `MAX_FAILED_ATTEMPTS`）
  - [x] 锁定时间: 15 分钟（可配置常量 `LOCKOUT_DURATION`，15 * 60 * 1000 ms）
  - [x] `checkIPLocked(ip)`: 检查是否在锁定中（解析 locked_until 与当前时间比较）
  - [x] `recordLoginFailure(ip)`: 递增失败计数，达到阈值自动设置 locked_until
  - [x] `recordLoginSuccess(ip)`: 清除该 IP 的失败记录
  - [x] 锁定状态返回 429 + 错误信息 + 剩余秒数
- [x] **登录接口集成**
  - [x] 登录路由注册 `preHandler: [loginRateLimitMiddleware]`
  - [x] 失败响应带 `remainingAttempts` 和 `locked` 状态
  - [x] 锁定后前端显示锁定提示和剩余秒数
- [x] **管理后台 IP 管理**
  - [x] 查看所有登录限制记录（IP、失败次数、锁定状态、最后尝试时间）
  - [x] 手动解锁 IP（删除记录或设置 locked_until = null）
  - [x] 修改锁定到期时间
  - [x] 分页展示

### 4B.5 系统配置管理 ✅
- [x] `system_configs` 表重构（统一管理系统配置）
  - [x] 上传配置（配置项见 4B.3）
  - [x] 通用博客配置（blogTitle, heroTitle, heroSubtitle 等）
- [x] **系统状态面板** (SystemManager.vue)
  - [x] **系统状态卡片**: 运行时间(uptime)、Node.js 版本、环境(development/production)、应用版本
  - [x] **资源监控**: CPU 使用率(os.loadavg)、内存使用量/总量/百分比(process.memoryUsage + os.totalmem)，带颜色分级（<60% 绿, 60-80% 黄, >80% 红）
  - [x] **请求统计**: 总请求数、平均响应时间、按日志级别统计（error/warn/info/debug）、状态码分布
  - [x] 内存计数器实时追踪（request-stats 插件）
- [x] **上传配置管理界面**
  - [x] 允许的图片类型（多选 checkboxes: JPEG/PNG/GIF/WebP/SVG/BMP/TIFF）
  - [x] 最大文件大小输入（1-100 MB） + 数字校验
  - [x] 默认图片 URL 输入 + URL 格式校验（http/https 协议）
  - [x] 图片基础 URL 输入 + URL 格式校验
  - [x] 本地存储开关 (enableLocalStorage)
  - [x] 保存按钮 + 验证反馈（输入校验失败时提示具体错误）
- [x] **危险操作区域**（需 NDialog 二次确认）
  - [x] 数据库重置（清空所有数据并重新初始化，不可恢复）
  - [x] 数据导出（.db 文件 / .sql 文件两种格式）
  - [x] 请求统计重置
- [x] 所有操作需要管理员权限 (requireAdmin)

### 4B.6 其他 UI 增强 ✅
- [x] 导航栏添加"页面设置"按钮
  - [x] 弹出面板集成主题/透明度/模糊度控制
  - [x] 背景图片选择和Bing每日图片集成

**里程碑**: 丰富的视觉体验 + 完善的管理能力 ✅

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

### 整体完成度: 95%

| 阶段 | 状态 | 完成度 | 关键成果 |
|------|------|--------|----------|
| **阶段1: 基础架构** | ✅ 完成 | 100% | 可浏览博客内容 |
| **阶段2: 核心功能** | ✅ 完成 | 100% | 搜索、评论、统计、RSS、暗色模式、SEO |
| **阶段3: 管理后台** | ✅ 完成 | 100% | 完整 CRUD 功能、JWT 认证、数据导出 |
| **阶段4: 高级功能** | ✅ 完成 | 100% | 性能优化、PWA、系列/专题、访问统计 |
| **阶段4B: 视觉与体验增强** | ✅ 完成 | 100% | 图片管理✅、上传配置管理✅、全局背景✅、透明度/模糊度✅、登录限制✅、系统配置✅、页面设置面板✅ |
| **阶段5: 部署运维** | ⏳ 未开始 | 0% | - |
| **阶段6: 扩展生态** | ⏳ 未开始 | 0% | - |

### 当前优先级任务

#### 高优先级 ✅ 已完成
- [x] 全局背景系统 (CSS 渐变 + 自定义图片背景切换) ✅
- [x] 背景透明度与模糊度调节面板 ✅
- [x] 图片管理（上传/列表/删除/配置管理）✅

#### 中优先级 ✅ 已完成
- [x] 登录频率限制（IP 级别暴力破解防护）✅
- [x] 系统配置管理（状态面板、上传配置✅、数据导出）✅
- [x] 页面设置面板（导航栏入口）✅

#### 低优先级 ⏳ 待开始
- [ ] Docker 容器化部署
- [ ] CI/CD 工作流
- [ ] Nginx 反向代理配置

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
- ✅ 完成 4B.3 图片管理功能
  - 数据库: uploaded_images 表添加 post_id 字段，新增 post_images 关联表
  - Repository: 支持图片与文章关联、孤儿图片检测
  - API: 单文件/批量上传、孤儿图片查询/清理、上传配置管理
  - 前端: 图片选择器(ImagePickerModal)、图片管理页面、上传配置管理界面
  - 实现方案: 采用"方案 A"轻量级关联，兼容现有 Markdown 编辑器
- ✅ 补充阶段4B: 视觉与体验增强（5项新功能加入路线图）
  - 全局背景系统、透明度/模糊度调节、图片管理、登录频率限制、系统配置管理

### 2026-05-10
- ✅ 完成阶段4性能优化
  - 图片懒加载 (IntersectionObserver)
  - 响应压缩 (@fastify/compress)
  - 数据库索引优化
- ✅ 完成相关文章推荐功能
- ✅ 完成阅读进度保存功能
- ✅ 完成分享功能 (Web Share API)

### 2026-05-10
- ✅ 完成阶段4全部剩余功能
  - Pinia 数据持久化 (pinia-plugin-persistedstate)
  - API 响应缓存 (Memory Cache, 含缓存失效)
  - 文章系列/专题功能 (数据库表 + API + 前后端展示)
  - PWA 支持 (vite-plugin-pwa, Service Worker, 安装提示)
  - 访问统计 (自研简单版, 每日页面追踪 + 仪表盘图表)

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
