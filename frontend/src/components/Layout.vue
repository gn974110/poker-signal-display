<template>
  <el-container class="layout-container">
    <el-header class="header">
      <el-row align="middle" justify="space-between">
        <el-col :span="6">
          <h1 class="title">Poker Signal Display</h1>
        </el-col>
        <el-col :span="6" class="header-actions">
          <el-button type="primary" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </el-col>
      </el-row>
    </el-header>

    <el-main class="main-content">
      <slot />
    </el-main>

    <el-footer class="footer">
      <el-text size="small" type="info">
        © 2025 Poker Signal Display System
      </el-text>
    </el-footer>
  </el-container>
</template>

<script setup>
import { Refresh } from '@element-plus/icons-vue'

const emit = defineEmits(['refresh'])

const refreshData = () => {
  emit('refresh')
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.header {
  background-color: #409eff;
  color: white;
  padding: 0 20px;
  line-height: 60px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.header-actions {
  text-align: right;
}

.main-content {
  padding: 20px;
  background-color: #f5f7fa;
  overflow-y: auto;
}

.footer {
  background-color: #f8f9fa;
  text-align: center;
  padding: 10px;
  border-top: 1px solid #e9ecef;
}
</style>