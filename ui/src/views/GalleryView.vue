<script setup lang="ts">
import AppNavbar from '@/components/AppNavbar.vue'
</script>

<template>
  <div class="gallery-page">
    <AppNavbar />
    <main class="main-container">
      <div class="placeholder-content">
        <el-empty description="相册功能开发中" />
      </div>
    </main>
  </div>
</template>

<style scoped>
.gallery-page {
  min-height: 100vh;
}

.main-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: var(--space-2xl) var(--space-lg);
}

.placeholder-content {
  padding: var(--space-4xl) 0;
}
</style>
