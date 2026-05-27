<template>
  <div class="heatmap-placeholder">
    <div class="header">
      <strong>分布热力图</strong>
      <small v-if="pageTitle">（{{ pageTitle }}）</small>
    </div>
    <div class="body">
      <p>Heatmap 组件占位。props: {{ taxonKeys?.join(', ') || '无' }}</p>
    </div>
  </div>
  
</template>

<script setup>
// 简易占位组件，避免构建期间因缺失依赖报错
defineProps({
  taxonKeys: { type: Array, default: () => [] },
  pageTitle: { type: String, default: '' }
})
</script>

<style scoped>
.heatmap-placeholder {
  width: 100%;
  min-height: 280px;
  background: #f3f7f4;
  border: 1px dashed #b9d5c3;
  border-radius: 10px;
  color: #3A6B54;
  display: flex;
  flex-direction: column;
}
.header {
  padding: 10px 12px;
  border-bottom: 1px dashed #cfe3d7;
}
.body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}
</style>