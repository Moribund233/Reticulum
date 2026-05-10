<script setup lang="ts">
import AppNavbar from '@/components/AppNavbar.vue'
</script>

<template>
  <div class="about-page">
    <AppNavbar />
    <main class="main-container">
      <div class="about-content">
        <h1 class="page-title">关于</h1>
        <div class="about-card">
          <p>Reticulum 是一个基于 Vue 3 + Fastify 构建的现代博客系统。</p>
          <p>功能开发中，敬请期待...</p>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.about-page {
  min-height: 100vh;
}

.main-container {
  max-width: 800px;
  margin: 0 auto;
  padding: var(--space-2xl) var(--space-lg);
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: var(--space-xl);
  color: var(--text-primary);
}

.about-card {
  background: rgba(var(--bg-primary-rgb), var(--ui-opacity-card, 1));
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
  border: 1px solid var(--border-color);
  backdrop-filter: blur(var(--bg-blur-amount));
  -webkit-backdrop-filter: blur(var(--bg-blur-amount));
}

.about-card p {
  color: var(--text-secondary);
  line-height: 1.8;
  margin-bottom: var(--space-md);
}

.about-card p:last-child {
  margin-bottom: 0;
}
</style>
