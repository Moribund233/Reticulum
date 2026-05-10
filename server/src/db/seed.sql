-- Reticulum Blog 初始数据
-- 管理员信息通过环境变量注入
-- :admin_id, :admin_username, :admin_email, :admin_password_hash

-- 初始分类
INSERT INTO categories (id, name, slug, description) VALUES
  ('550e8400-e29b-41d4-a716-446655440000', '技术', 'jishu', '技术相关文章'),
  ('550e8400-e29b-41d4-a716-446655440001', '生活', 'shenghuo', '生活随笔'),
  ('550e8400-e29b-41d4-a716-446655440002', '随笔', 'suibi', '随想随记'),
  ('550e8400-e29b-41d4-a716-446655440003', '教程', 'jiaocheng', '教程与指南'),
  ('550e8400-e29b-41d4-a716-446655440004', '工具', 'gongju', '工具推荐与使用');

-- 初始标签
INSERT INTO tags (id, name, slug) VALUES
  ('660e8400-e29b-41d4-a716-446655440000', 'JavaScript', 'javascript'),
  ('660e8400-e29b-41d4-a716-446655440001', 'TypeScript', 'typescript'),
  ('660e8400-e29b-41d4-a716-446655440002', 'Vue', 'vue'),
  ('660e8400-e29b-41d4-a716-446655440003', 'React', 'react'),
  ('660e8400-e29b-41d4-a716-446655440004', 'Node.js', 'nodejs'),
  ('660e8400-e29b-41d4-a716-446655440005', 'Python', 'python'),
  ('660e8400-e29b-41d4-a716-446655440006', '数据库', 'shujuku'),
  ('660e8400-e29b-41d4-a716-446655440007', 'Docker', 'docker'),
  ('660e8400-e29b-41d4-a716-446655440008', 'Linux', 'linux'),
  ('660e8400-e29b-41d4-a716-446655440009', '前端', 'qianduan'),
  ('660e8400-e29b-41d4-a716-446655440010', '后端', 'houduan'),
  ('660e8400-e29b-41d4-a716-446655440011', 'DevOps', 'devops'),
  ('660e8400-e29b-41d4-a716-446655440012', '算法', 'suanfa'),
  ('660e8400-e29b-41d4-a716-446655440013', '设计模式', 'shejimoshi'),
  ('660e8400-e29b-41d4-a716-446655440014', '性能优化', 'xingnengyouhua');

-- 管理员用户（使用参数绑定）
INSERT INTO users (id, username, email, password_hash, display_name, role, is_active)
VALUES (:admin_id, :admin_username, :admin_email, :admin_password_hash, '管理员', 'admin', 1);

-- 示例文章 1
INSERT INTO posts (id, title, slug, excerpt, content, author_id, category_id, status, view_count, like_count, published_at)
VALUES (
  '770e8400-e29b-41d4-a716-446655440000',
  '欢迎使用 Reticulum 博客系统',
  'huanying-shiyong-reticulum',
  '这是 Reticulum 博客系统的第一篇文章，介绍系统的基本功能和使用方法。',
  '# 欢迎使用 Reticulum 博客系统

Reticulum 是一个基于 **Vue 3** + **Fastify** + **TypeScript** 构建的现代博客系统。

## 主要特性

- 高性能：使用 Fastify 框架，响应速度快
- Markdown 支持：支持完整的 Markdown 语法
- 现代化 UI：使用 Element Plus 组件库
- 响应式设计：适配各种设备
- 搜索功能：支持文章搜索

## 代码示例

```typescript
// 示例代码
function greet(name: string): string {
  return `Hello, ${name}!`
}

console.log(greet(\`Reticulum\`))
```

## 开始使用

1. 克隆项目代码
2. 安装依赖
3. 配置环境变量
4. 启动开发服务器

祝使用愉快！',
  :admin_id,
  '550e8400-e29b-41d4-a716-446655440000',
  'published',
  100,
  10,
  datetime('now', 'localtime')
);

-- 示例文章 1 的标签关联
INSERT INTO post_tags (post_id, tag_id) VALUES
  ('770e8400-e29b-41d4-a716-446655440000', '660e8400-e29b-41d4-a716-446655440000'),
  ('770e8400-e29b-41d4-a716-446655440000', '660e8400-e29b-41d4-a716-446655440001'),
  ('770e8400-e29b-41d4-a716-446655440000', '660e8400-e29b-41d4-a716-446655440009');

-- 示例文章 2
INSERT INTO posts (id, title, slug, excerpt, content, author_id, category_id, status, view_count, like_count, published_at)
VALUES (
  '770e8400-e29b-41d4-a716-446655440001',
  'TypeScript 最佳实践指南',
  'typescript-zuijia-shijian',
  '分享在日常开发中总结的 TypeScript 最佳实践和技巧。',
  '# TypeScript 最佳实践指南

TypeScript 是 JavaScript 的超集，提供了强大的类型系统。

## 类型推断

TypeScript 的类型推断非常智能：

```typescript
// 自动推断类型
const name = ''Alice'' // string
const age = 25 // number
const isActive = true // boolean
```

## 接口定义

使用接口定义对象结构：

```typescript
interface User {
  id: string
  name: string
  email?: string // 可选属性
}

const user: User = {
  id: ''1'',
  name: ''John''
}
```

## 泛型使用

泛型让代码更加灵活：

```typescript
function identity<T>(arg: T): T {
  return arg
}

const num = identity<number>(42)
const str = identity<string>(''hello'')
```

## 总结

TypeScript 能大大提高代码质量和开发效率。',
  :admin_id,
  '550e8400-e29b-41d4-a716-446655440000',
  'published',
  80,
  8,
  datetime('now', 'localtime')
);

-- 示例文章 2 的标签关联
INSERT INTO post_tags (post_id, tag_id) VALUES
  ('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001'),
  ('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440009');

-- 示例文章 3
INSERT INTO posts (id, title, slug, excerpt, content, author_id, category_id, status, view_count, like_count, published_at)
VALUES (
  '770e8400-e29b-41d4-a716-446655440002',
  'Vue 3 Composition API 入门',
  'vue3-composition-api-rumen',
  '详细介绍 Vue 3 Composition API 的使用方法和优势。',
  '# Vue 3 Composition API 入门

Composition API 是 Vue 3 的重要特性，提供了更灵活的代码组织方式。

## 基本用法

```vue
<script setup lang="ts">
import { ref, computed, onMounted } from ''vue''

// 响应式状态
const count = ref(0)

// 计算属性
const doubled = computed(() => count.value * 2)

// 方法
function increment() {
  count.value++
}

// 生命周期
onMounted(() => {
  console.log(''组件已挂载'')
})
</script>
```

## 组合式函数

将逻辑提取到可复用的函数中：

```typescript
// useCounter.ts
import { ref, computed } from ''vue''

export function useCounter(initialValue = 0) {
  const count = ref(initialValue)
  const doubled = computed(() => count.value * 2)

  function increment() {
    count.value++
  }

  return { count, doubled, increment }
}
```

## 优势

- 更好的代码复用
- 更清晰的逻辑组织
- 更好的 TypeScript 支持',
  :admin_id,
  '550e8400-e29b-41d4-a716-446655440003',
  'published',
  60,
  5,
  datetime('now', 'localtime')
);

-- 示例文章 3 的标签关联
INSERT INTO post_tags (post_id, tag_id) VALUES
  ('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440002'),
  ('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440009');

-- ============================================
-- 4B阶段：系统配置初始数据
-- ============================================

-- 上传配置
INSERT INTO system_configs (key, value) VALUES
  ('upload.allowedTypes', '["image/jpeg","image/png","image/gif","image/webp"]'),
  ('upload.maxFileSizeMB', '5'),
  ('upload.defaultImageUrl', 'https://www.bing.com/th?id=OHR.ZafraCastle_ROW1465653487_1920x1080.jpg'),
  ('upload.imageBaseUrl', '/uploads/images'),
  ('upload.enableLocalStorage', 'true');

-- 博客通用配置
INSERT INTO system_configs (key, value) VALUES
  ('blog.title', 'Reticulum Blog'),
  ('blog.heroTitle', 'Reticulum'),
  ('blog.heroSubtitle', '一个基于 Vue3 + Fastify 的现代博客系统'),
  ('blog.backgroundImage', ''),
  ('blog.backgroundEnabled', 'false');
