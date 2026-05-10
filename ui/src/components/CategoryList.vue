<script setup lang="ts">
import type { Category } from '@/types'

interface Props {
  /** 分类列表 */
  categories: Category[]
  /** 当前选中的分类 */
  activeCategory?: string
}

withDefaults(defineProps<Props>(), {
  activeCategory: '',
})

const emit = defineEmits<{
  (e: 'select', slug: string): void
}>()

/**
 * 选择分类
 * @param slug - 分类 slug
 */
function handleSelect(slug: string) {
  emit('select', slug)
}
</script>

<template>
  <aside class="sidebar-left">
    <h3 class="sidebar-title">分类</h3>
    <ul class="category-list">
      <li
        v-for="category in categories"
        :key="category.id"
        :class="['category-item', { active: activeCategory === category.slug }]"
        @click="handleSelect(category.slug)"
      >
        <span>{{ category.name }}</span>
        <span class="category-count">{{ category.postCount }}</span>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.sidebar-left {
  position: sticky;
  top: 88px;
  height: fit-content;
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  box-shadow: var(--shadow-md);
  border: 1px solid var(--border-color);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.sidebar-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-md);
  padding-left: var(--space-sm);
}

.category-list {
  list-style: none;
}

.category-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-sm) var(--space-md);
  margin-bottom: var(--space-xs);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  color: var(--text-secondary);
  font-size: 0.95rem;
  background: transparent;
}

.category-item:hover,
.category-item.active {
  background: var(--bg-secondary);
  color: var(--primary-color);
  box-shadow: var(--shadow-sm);
}

.category-count {
  font-size: 0.8rem;
  color: var(--text-muted);
  background: var(--bg-tertiary);
  padding: 2px 8px;
  border-radius: 12px;
  min-width: 24px;
  text-align: center;
}

.category-item:hover .category-count,
.category-item.active .category-count {
  background: var(--primary-light);
  color: var(--primary-color);
}

@media (max-width: 1200px) {
  .sidebar-left {
    display: none;
  }
}
</style>
