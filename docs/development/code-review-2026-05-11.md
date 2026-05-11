# Fastify 后端代码审查报告

**日期**: 2026-05-11
**范围**: `server/src/` 全部源文件
**对照**: `docs/development/roadmap.md`

## 修复记录

| 日期 | 问题 | 状态 |
|------|------|------|
| 2026-05-11 | 🔴 S-1 数据库路径硬编码 | ✅ 已修复 — 新增 `getDatabaseFilePath()` 从 DATABASE_URL 解析 |
| 2026-05-11 | 🔴 S-2 重置数据库逻辑错误 | ✅ 已修复 — 先 `resetDatabase()` 再 `initDatabase()` |
| 2026-05-11 | 🔴 S-3 上传文件目录不匹配 | ✅ 已修复 — `public/uploads/images/` → `uploads/images/` |
| 2026-05-11 | 🔴 S-4 管理员路由保护 | ✅ 已修复 — `rate-limits.ts` `system.ts` `root.ts` 共12处升级为 `requireAdmin` |
| 2026-05-11 | 🟡 B-1 Cache.clear() 无参不清空 | ✅ 已修复 — `!pattern` → `pattern === undefined` |
| 2026-05-11 | 🟡 B-2 imageUrlHistory 时区不一致 | ✅ 已修复 — `CURRENT_TIMESTAMP` → `datetime('now','localtime')` |
| 2026-05-11 | 🟡 B-6 analytics/views 权限不足 | ✅ 已修复 — `authenticate` → `requireAdmin` |
| 2026-05-11 | 🔵 Q-8 initializeDefaultConfigs() 未调用 | ✅ 已修复 — 在 `database.ts` 插件中自动调用 |
| 2026-05-11 | 🟠 H-2 JWT 硬编码弱密钥 | ✅ 已修复 — 启动时检测 `JWT_SECRET` 并输出警告 |
| 2026-05-11 | 🟡 B-4 评论不校验文章状态 | ✅ 已修复 — 创建评论时校验 `post.status === 'published'` |
| 2026-05-11 | 🟡 B-5 静默吞错误 | ✅ 已修复 — 空 catch → `request.log.error` |
| 2026-05-11 | 🔵 Q-5 缺少 SQLite WAL 模式 | ✅ 已修复 — 启动时执行 `PRAGMA journal_mode=WAL` |

> **验证**: `tsc --noEmit` 0 errors, ESLint 0 errors, 服务启动正常。

---

## 一、功能完整性

| 阶段 | roadmap状态 | 实际状态 | 说明 |
|------|------------|----------|------|
| 阶段1 基础架构 | ✅ 100% | ✅ 完整 |  |
| 阶段2 核心功能 | ✅ 100% | ✅ 完整 |  |
| 阶段3 管理后台 | ✅ 100% | ✅ 完整 |  |
| 阶段4 高级功能 | ✅ 100% | ✅ 完整 |  |
| **阶段4B** | ⏳ 40% | **~85%** | 代码超前于roadmap勾选状态 |

### 阶段4B 明细

| 子项 | 状态 | 备注 |
|------|------|------|
| 4B.1 全局背景系统 | ✅ | 数据库配置 + Bing图片集成 + API |
| 4B.2 透明度/模糊度 | ✅ | 纯前端，无后端依赖 |
| 4B.3 图片管理 | ✅ | 上传/同步/孤儿清理/URL历史/防盗链代理 |
| 4B.4 登录频率限制 | ⚠️ 代码已实现，roadmap未勾选 | 完整：表+插件+中间件+管理员管理API |
| 4B.5 系统配置管理 | ❌ `initializeDefaultConfigs()` 未调用 | 启动时不写默认配置到数据库 |
| 4B.6 UI增强 | ✅ | 纯前端 |

---

## 二、严重缺陷

### 🔴 S-1: 数据库路径硬编码

**文件**: `routes/admin/system.ts:82,107,223,255,305`

```typescript
const dbPath = path.join(process.cwd(), 'data', 'blog.db')
// 实际路径: data/reticulum.db (来自 .env DATABASE_URL)
```

**影响**: 系统状态页面数据库大小显示0；数据库导出/下载API指向不存在的文件；DB重置路径也错误。

---

### 🔴 S-2: 重置数据库逻辑错误

**文件**: `routes/admin/system.ts:410`

```typescript
await initDatabase()   // 表已存在时什么都不做
// 应改为: await resetDatabase() 然后 initDatabase()
```

**影响**: "重置数据库"功能完全无效，不会清空任何数据。

---

### 🔴 S-3: 上传文件目录不匹配

**文件**: `uploadService.ts:25` vs `app.ts:127`

| 操作 | 路径 |
|------|------|
| 保存文件 | `public/uploads/images/` |
| 静态服务 | `uploads/` (从 `process.cwd() + '/uploads'`) |

**影响**: 上传的图片无法通过静态文件服务访问，所有已上传图片返回404。

---

### 🔴 S-4: 管理员路由保护未达标

多个路由使用 `fastify.authenticate`（仅验证JWT有效）而不是 `fastify.requireAdmin`（需admin角色）：

| 文件 | 端点 | 风险 |
|------|------|------|
| `routes/admin/rate-limits.ts` | GET/POST/DELETE /login-rate-limits/* | 普通用户可管理IP锁定 |
| `routes/admin/system.ts` | GET /system/status | 系统状态泄露 |
| `routes/admin/system.ts` | GET /system/request-stats | 统计数据泄露 |
| `routes/admin/system.ts` | GET /system/export-db / export-sql | 数据库文件泄露 |
| `routes/admin/system.ts` | GET /system/download-db / download-sql | 可直接下载DB |
| `routes/admin/system.ts` | POST /system/reset-db | 可重置数据库 |

---

## 三、高危问题

### 🟠 H-1: 缺少 `/api` 路由前缀

所有路由实际注册在 `/posts`、`/categories`、`/admin/posts` 等路径下，但Swagger文档和前端调用预期的是 `/api/posts`、`/api/categories`、`/api/admin/posts`。目前依赖前端Vite代理反向映射。

### 🟠 H-2: JWT 硬编码弱密钥

**文件**: `app.ts:66`
```typescript
secret: process.env.JWT_SECRET || 'your-secret-key'
```
生产环境忘记设置 `JWT_SECRET` 时会使用公开的弱密钥。

### 🟠 H-3: 明文管理员密码在Git历史

`.env` 中 `ADMIN_PASSWORD=admin123` 已提交到版本控制。

### 🟠 H-4: password_hash 可能泄露

`users.ts:196` `findByUsernameOrEmail()` 返回类型包含 `passwordHash` 字段，调用方需注意手动过滤，否则API响应可能包含密码哈希。

---

## 四、Bug级问题

### 🟡 B-1: Cache.clear() 无参行为异常

**文件**: `utils/cache.ts:36-39`

当 `clear()` 无参调用时，`pattern=undefined`，`key.includes(undefined)` 转为 `key.includes('undefined')`，不会清空任何缓存。

### 🟡 B-2: imageUrlHistory 时区不一致

**文件**: `db/repositories/imageUrlHistory.ts:105`
```sql
UPDATE image_url_history SET created_at = CURRENT_TIMESTAMP  -- UTC
```
其余所有代码使用 `datetime('now', 'localtime')`。

### 🟡 B-3: 文件同步 MIME 类型未小写化

**文件**: `services/uploadService.ts:278`

`mimeTypeMap` 使用小写键，但 `getFileExtension()` 保留原始大小写，`.JPG` 不会被匹配到 `image/jpeg`。

### 🟡 B-4: 评论不校验文章状态

**文件**: `routes/comments/index.ts:149`

创建评论时仅检查文章存在性，未校验文章是否为 `published` 状态。草稿文章也能接收评论。

### 🟡 B-5: 静默吞错误

**文件**: `routes/posts/index.ts:291`
```typescript
postsRepo.incrementViewCount(post.id).catch(() => {})
```
浏览量递增失败时无日志、无告警。

### 🟡 B-6: 管理员 `analytics/views` 权限不足

**文件**: `routes/root.ts:92` 使用 `fastify.authenticate` 而非 `requireAdmin`。

---

## 五、架构 & 代码质量问题

### 🔵 Q-1: Repository 层大量重复

`posts.ts` 中 `findBySlug` 和 `findById` 有80%的SQL/映射逻辑重复，应提取公共函数。

### 🔵 Q-2: N+1 查询

`findBySlug()` 和 `findById()` 每次获取文章详情需3次独立的SQL查询（文章 + 标签 + 系列），可用LEFT JOIN优化。

### 🔵 Q-3: 内存缓存使用 FIFO 淘汰

`utils/cache.ts` 达到 `maxSize` 后删除第一个插入的key，而非 LRU 淘汰。热点数据可能被意外清除。

### 🔵 Q-4: 两套独立缓存机制

`utils/cache.ts` 和 `services/configService.ts` 各自实现了过期缓存。应统一使用一套。

### 🔵 Q-5: 缺少 SQLite WAL 模式

未设置 `PRAGMA journal_mode=WAL`，并发写入场景下可能遇到 SQLITE_BUSY。

### 🔵 Q-6: 搜索未使用 FTS5

`LIKE '%keyword%'` 在大量内容场景下性能严重下降，应使用 SQLite FTS5。

### 🔵 Q-7: 管理员用户管理API缺失

缺少创建/编辑/删除管理员用户的后端接口。

### 🔵 Q-8: `initializeDefaultConfigs()` 未接入启动流程

`configService.ts:335` 定义的初始化函数从未在 `app.ts` 或 `database.ts` 中调用，新部署时 `system_configs` 表为空。

---

## 六、改进建议

1. 在 `autoload` 注册时增加 `prefix: '/api'` 统一路由前缀
2. 利用 `error-handler.ts` 统一处理错误，减少路由中手动 try-catch
3. 接入 `@fastify/env` 验证环境变量（依赖已在 package.json 中）
4. 使用路由 schema 中的 `format: 'email'` / `minLength` 替代手动验证
5. 添加健康检查端点日志轮转
6. 引入 `.env.example` 说明所有必填变量（已有，但缺少注释）
7. 固定 `pnpm-lock.yaml` 版本锁定
