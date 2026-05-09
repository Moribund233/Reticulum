# Reticulum Blog Backend

基于 Fastify + TypeScript 构建的博客后端 API。

## 技术栈

- **Fastify 5.x** - 高性能 Node.js Web 框架
- **TypeScript** - 类型安全的 JavaScript 超集
- **@fastify/autoload** - 自动加载插件和路由
- **@fastify/swagger** - API 文档自动生成
- **@fastify/cors** - 跨域支持
- **@fastify/helmet** - 安全头部
- **@fastify/jwt** - JWT 认证
- **@fastify/rate-limit** - 速率限制

## 项目结构

```
server/
├── src/
│   ├── app.ts              # 应用入口
│   ├── types/              # TypeScript 类型定义
│   │   └── index.ts
│   ├── plugins/            # Fastify 插件
│   │   ├── sensible.ts     # HTTP 错误处理
│   │   └── support.ts      # 工具装饰器
│   └── routes/             # API 路由
│       ├── root.ts         # 根路由
│       ├── posts/          # 文章相关
│       ├── categories/     # 分类相关
│       └── tags/           # 标签相关
├── dist/                   # 编译输出
├── test/                   # 测试文件
├── package.json
├── tsconfig.json
└── .env.example
```

## 快速开始

### 1. 安装依赖

```bash
cd d:\Project\Nodejs\Reticulum\server
pnpm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件
```

### 3. 开发模式启动

```bash
pnpm dev
```

### 4. 生产构建

```bash
pnpm build
pnpm start
```

## API 端点

| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/` | 服务状态 |
| GET | `/health` | 健康检查 |
| GET | `/documentation` | Swagger UI 文档 |
| GET | `/api/stats` | 博客统计 |
| GET | `/api/posts` | 文章列表 |
| GET | `/api/posts/:slug` | 文章详情 |
| GET | `/api/posts/featured` | 推荐文章 |
| GET | `/api/categories` | 分类列表 |
| GET | `/api/categories/:slug` | 分类详情 |

## 脚本命令

```bash
pnpm dev          # 开发模式（热重载）
pnpm build        # TypeScript 编译
pnpm start        # 生产模式运行
pnpm typecheck    # 类型检查
pnpm lint         # ESLint 检查
```

## 环境变量

| 变量名 | 默认值 | 描述 |
|--------|--------|------|
| PORT | 3000 | 服务器端口 |
| HOST | 0.0.0.0 | 服务器主机 |
| NODE_ENV | development | 运行环境 |
| CORS_ORIGIN | - | 允许的跨域来源 |
| JWT_SECRET | - | JWT 密钥 |
