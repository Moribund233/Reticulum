# =============================================================
# Reticulum Blog Server — 多阶段 Docker 构建
# =============================================================
# 构建（国内镜像推荐）:
#   docker build -t reticulum-server \
#     --build-arg REGISTRY=https://registry.npmmirror.com \
#     -f Dockerfile .
#
# 构建（默认源）:
#   docker build -t reticulum-server -f Dockerfile .
#
# 运行:
#   docker run -d \
#     -p 3000:3000 \
#     -v ./server/data:/app/data \
#     -v ./server/uploads:/app/uploads \
#     -v ./server/.env:/app/.env \
#     --name reticulum reticulum-server
# =============================================================

ARG REGISTRY=https://registry.npmjs.org

# =============================================================
# Stage 1 — 安装依赖 + TypeScript 编译
# =============================================================
FROM node:22-alpine AS build

ARG REGISTRY

# 配置 npm 镜像源（npm / pnpm 都会继承此配置）
RUN npm config set registry ${REGISTRY}

# 安装 pnpm（不走 corepack — corepack 强制从 npmjs.org 下载，
# 国内网络下会失败或极慢。npm install -g 则走已配置的镜像源）
RUN npm install -g pnpm@10

WORKDIR /build

# 层 1：依赖清单（最大化 Docker 层缓存）
COPY server/package.json server/pnpm-lock.yaml ./

# 安装全部依赖（含开发依赖：typescript 等）
RUN pnpm install --frozen-lockfile

# 层 2：源码 + 编译
COPY server/tsconfig.json ./
COPY server/src ./src
COPY server/scripts ./scripts

RUN pnpm build

# SQL 文件是运行时资源，tsc 不会编译纯 SQL 文件到 dist/
# 需要手动复制到与编译后的 db/index.js 同一目录
RUN cp src/db/schema.sql dist/db/ && cp src/db/seed.sql dist/db/ && echo "--- SQL files copied ---"

# 验证编译产物
RUN test -f dist/app.js && echo "--- BUILD OK: dist/app.js exists ---"


# =============================================================
# Stage 2 — 精简生产镜像
# =============================================================
FROM node:22-alpine AS production

ARG REGISTRY

WORKDIR /app

# tini — 正确传递 Docker 信号到 Node.js
RUN apk add --no-cache tini

# 配置镜像源
RUN npm config set registry ${REGISTRY}

# 安装 pnpm（同上理由：不用 corepack）
RUN npm install -g pnpm@10

# 层 1：生产依赖
COPY server/package.json server/pnpm-lock.yaml ./

# 仅安装生产依赖，跳过 postinstall 脚本
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

# 层 2：编译产物
COPY --from=build /build/dist ./dist

# 层 3：运行时目录（会被外部卷挂载覆盖）
RUN mkdir -p /app/data /app/uploads

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/posts?page=1\&pageSize=1 || exit 1

EXPOSE 3000

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/app.js"]
