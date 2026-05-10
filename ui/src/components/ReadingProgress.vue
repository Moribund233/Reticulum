<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  progress: number // 0-100
}

const props = defineProps<Props>()

const displayProgress = computed(() => Math.min(100, Math.max(0, props.progress)))
</script>

<template>
  <div class="reading-progress-container">
    <div
      class="reading-progress-bar"
      :style="{ width: `${displayProgress}%` }"
    />
  </div>
</template>

<style scoped>
.reading-progress-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: transparent;
  z-index: 9999;
}

.reading-progress-bar {
  height: 100%;
  background: linear-gradient(90deg, var(--el-color-primary, #409eff), var(--el-color-success, #67c23a));
  transition: width 0.1s ease-out;
  box-shadow: 0 0 10px rgba(64, 158, 255, 0.5);
}
</style>
