<template>
  <div class="filter-tags">
    <div class="tags-header">
      <span class="tags-title">已套用的篩選條件：</span>
      <el-button
        v-if="filters.length > 0"
        type="text"
        size="small"
        @click="clearAll"
      >
        <el-icon><Close /></el-icon>
        清除全部
      </el-button>
    </div>

    <div class="tags-container">
      <transition-group name="tag" tag="div" class="tags-list">
        <div
          v-for="filter in filters"
          :key="filter.key"
          class="filter-tag-item"
        >
          <el-tag
            :type="getTagType(filter.type)"
            :effect="getTagEffect(filter.type)"
            closable
            @close="removeFilter(filter.key)"
            class="filter-tag"
          >
            <el-icon v-if="getTagIcon(filter.type)" class="tag-icon">
              <component :is="getTagIcon(filter.type)" />
            </el-icon>
            <span class="tag-label">{{ filter.label }}</span>
            <el-badge
              v-if="filter.count"
              :value="filter.count"
              class="tag-badge"
            />
          </el-tag>
        </div>
      </transition-group>

      <!-- 空狀態 -->
      <div v-if="filters.length === 0" class="empty-state">
        <el-icon class="empty-icon"><Filter /></el-icon>
        <span class="empty-text">尚未套用任何篩選條件</span>
      </div>
    </div>

    <!-- 篩選統計 -->
    <div v-if="showStats && filters.length > 0" class="filter-stats">
      <el-divider />
      <div class="stats-content">
        <el-icon><InfoFilled /></el-icon>
        <span>已套用 {{ filters.length }} 個篩選條件</span>
        <el-button type="text" size="small" @click="toggleDetails">
          {{ showDetails ? '收起詳情' : '查看詳情' }}
        </el-button>
      </div>

      <!-- 詳細信息 -->
      <el-collapse-transition>
        <div v-show="showDetails" class="filter-details">
          <div
            v-for="filter in filters"
            :key="filter.key"
            class="detail-item"
          >
            <el-icon class="detail-icon">
              <component :is="getTagIcon(filter.type)" />
            </el-icon>
            <div class="detail-content">
              <span class="detail-label">{{ getFilterCategoryName(filter.key) }}</span>
              <span class="detail-value">{{ filter.label }}</span>
            </div>
          </div>
        </div>
      </el-collapse-transition>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  Close,
  Filter,
  InfoFilled,
  Calendar,
  Trophy,
  User,
  Timer,
  Money,
  Playing
} from '@element-plus/icons-vue'

// Props
const props = defineProps({
  filters: {
    type: Array,
    default: () => []
  },
  showStats: {
    type: Boolean,
    default: true
  }
})

// Emits
const emit = defineEmits(['remove', 'clear'])

// 響應式數據
const showDetails = ref(false)

// 計算屬性
const filterCount = computed(() => props.filters.length)

// 方法
const removeFilter = (filterKey) => {
  emit('remove', filterKey)
}

const clearAll = () => {
  emit('clear')
}

const toggleDetails = () => {
  showDetails.value = !showDetails.value
}

const getTagType = (filterType) => {
  const typeMap = {
    date: 'primary',
    multiple: 'success',
    range: 'warning',
    single: 'info'
  }
  return typeMap[filterType] || 'info'
}

const getTagEffect = (filterType) => {
  return filterType === 'date' ? 'dark' : 'light'
}

const getTagIcon = (filterType) => {
  const iconMap = {
    date: Calendar,
    multiple: Trophy,
    range: User,
    single: Filter
  }
  return iconMap[filterType]
}

const getFilterCategoryName = (filterKey) => {
  const categoryMap = {
    dateRange: '日期範圍',
    gameResults: '遊戲結果',
    tableTypes: '桌台類型',
    playerRange: '玩家數量',
    durationRange: '遊戲時長',
    potRange: '底池範圍',
    handCountRange: '手牌數量'
  }
  return categoryMap[filterKey] || filterKey
}

const getFilterDescription = (filter) => {
  const descriptions = {
    dateRange: '設定遊戲的時間範圍',
    gameResults: '篩選特定的遊戲結果類型',
    tableTypes: '選擇特定的桌台類型',
    playerRange: '限制參與玩家的數量範圍',
    durationRange: '設定遊戲時長的範圍',
    potRange: '限制底池金額的範圍',
    handCountRange: '設定手牌數量的範圍'
  }
  return descriptions[filter.key] || '自訂篩選條件'
}
</script>

<style scoped>
.filter-tags {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e9ecef;
}

.tags-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.tags-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.tags-container {
  min-height: 32px;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.filter-tag-item {
  transition: all 0.3s ease;
}

.filter-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  font-size: 13px;
  border-radius: 4px;
  cursor: default;
}

.tag-icon {
  font-size: 12px;
}

.tag-label {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-badge {
  margin-left: 4px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  color: #909399;
  font-size: 14px;
}

.empty-icon {
  font-size: 16px;
}

.empty-text {
  font-style: italic;
}

.filter-stats {
  margin-top: 12px;
}

.stats-content {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #606266;
  padding: 8px 0;
}

.filter-details {
  padding: 12px 0;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid #f0f0f0;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-icon {
  color: #909399;
  font-size: 14px;
}

.detail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.detail-label {
  font-size: 12px;
  color: #909399;
  font-weight: 500;
}

.detail-value {
  font-size: 13px;
  color: #303133;
}

/* 動畫效果 */
.tag-enter-active,
.tag-leave-active {
  transition: all 0.3s ease;
}

.tag-enter-from {
  opacity: 0;
  transform: scale(0.8);
}

.tag-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

.tag-move {
  transition: transform 0.3s ease;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .filter-tags {
    padding: 12px;
  }

  .tags-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .tags-list {
    gap: 6px;
  }

  .filter-tag {
    padding: 4px 8px;
    font-size: 12px;
  }

  .tag-label {
    max-width: 150px;
  }

  .empty-state {
    padding: 15px;
    font-size: 13px;
  }

  .stats-content {
    font-size: 12px;
  }

  .detail-item {
    padding: 4px 0;
  }

  .detail-label {
    font-size: 11px;
  }

  .detail-value {
    font-size: 12px;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-tag) {
  border: 1px solid transparent;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

:deep(.el-tag--primary) {
  background-color: #ecf5ff;
  border-color: #b3d8ff;
  color: #409eff;
}

:deep(.el-tag--success) {
  background-color: #f0f9ff;
  border-color: #b3e5fc;
  color: #67c23a;
}

:deep(.el-tag--warning) {
  background-color: #fdf6ec;
  border-color: #f5dab1;
  color: #e6a23c;
}

:deep(.el-tag--info) {
  background-color: #f4f4f5;
  border-color: #d3d4d6;
  color: #909399;
}

:deep(.el-tag .el-icon) {
  margin-right: 4px;
}

:deep(.el-badge) {
  vertical-align: baseline;
}

:deep(.el-badge__content) {
  font-size: 10px;
  padding: 0 4px;
  height: 16px;
  line-height: 16px;
}

:deep(.el-divider) {
  margin: 8px 0;
}

:deep(.el-divider--horizontal) {
  border-top-color: #e4e7ed;
}
</style>