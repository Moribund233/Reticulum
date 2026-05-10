<script setup lang="ts">
import { Message, ChatDotRound, Collection } from '@element-plus/icons-vue'

interface Props {
  /** 用户名 */
  name?: string
  /** 个人简介 */
  bio?: string
  /** 头像 URL */
  avatar?: string
  /** 文章数量 */
  postCount?: number
  /** 分类数量 */
  categoryCount?: number
  /** 标签数量 */
  tagCount?: number
}

withDefaults(defineProps<Props>(), {
  name: 'Quinn',
  bio: 'Action speak louder than words',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
  postCount: 13,
  categoryCount: 11,
  tagCount: 6,
})

const socialLinks = [
  { icon: Collection, title: 'GitHub', url: '#' },
  { icon: Message, title: '邮箱', url: '#' },
  { icon: ChatDotRound, title: '微信', url: '#' },
  { icon: Collection, title: 'RSS', url: '#' },
]
</script>

<template>
  <aside class="profile-card">
    <img :src="avatar" :alt="name" class="profile-avatar">
    <div class="profile-main">
      <h1 class="profile-name">{{ name }}</h1>
      <p class="profile-bio">{{ bio }}</p>
      <div class="profile-stats">
        <div class="stat-item">
          <div class="stat-value">{{ postCount }}</div>
          <div class="stat-label">文章</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ categoryCount }}</div>
          <div class="stat-label">分类</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ tagCount }}</div>
          <div class="stat-label">标签</div>
        </div>
      </div>
      <div class="profile-social">
        <a
          v-for="link in socialLinks"
          :key="link.title"
          :href="link.url"
          class="social-link"
          :title="link.title"
        >
          <el-icon :size="18">
            <component :is="link.icon" />
          </el-icon>
        </a>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.profile-card {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  box-shadow: var(--shadow-md);
  height: fit-content;
  position: sticky;
  top: 88px;
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.profile-avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: var(--space-md);
  border: 4px solid var(--primary-light);
}

.profile-name {
  font-size: 1.5rem;
  font-weight: 700;
  margin-bottom: var(--space-xs);
}

.profile-bio {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: var(--space-lg);
}

.profile-stats {
  display: flex;
  gap: var(--space-lg);
  margin-bottom: var(--space-lg);
  padding-bottom: var(--space-lg);
  border-bottom: 1px solid var(--border-color);
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.profile-social {
  display: flex;
  gap: var(--space-sm);
}

.social-link {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background: var(--bg-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  text-decoration: none;
  transition: all var(--transition-fast);
}

.social-link:hover {
  background: var(--primary-color);
  color: white;
  transform: translateY(-2px);
}

@media (max-width: 900px) {
  .profile-card {
    position: static;
    display: flex;
    gap: var(--space-xl);
    align-items: center;
  }

  .profile-main {
    flex: 1;
  }
}

@media (max-width: 640px) {
  .profile-card {
    flex-direction: column;
    text-align: center;
  }

  .profile-stats {
    justify-content: center;
  }

  .profile-social {
    justify-content: center;
  }
}
</style>
