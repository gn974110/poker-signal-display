<template>
  <div class="signal-timeline">
    <el-card class="timeline-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h4>
            <el-icon><Clock /></el-icon>
            遊戲狀態時間軸
          </h4>
          <div class="header-controls">
            <el-button-group>
              <el-button
                :type="viewMode === 'vertical' ? 'primary' : 'default'"
                size="small"
                @click="viewMode = 'vertical'"
              >
                垂直
              </el-button>
              <el-button
                :type="viewMode === 'horizontal' ? 'primary' : 'default'"
                size="small"
                @click="viewMode = 'horizontal'"
              >
                水平
              </el-button>
            </el-button-group>
            <el-button
              size="small"
              :icon="autoRefresh ? 'VideoPause' : 'VideoPlay'"
              @click="toggleAutoRefresh"
            >
              {{ autoRefresh ? '暫停' : '自動刷新' }}
            </el-button>
          </div>
        </div>
      </template>

      <!-- 時間軸內容 -->
      <div v-if="timelineData.length > 0" :class="['timeline-container', viewMode]">
        <el-timeline v-if="viewMode === 'vertical'" :reverse="false">
          <el-timeline-item
            v-for="(item, index) in timelineData"
            :key="`timeline-${index}`"
            :timestamp="formatTimestamp(item.timestamp)"
            :type="getTimelineType(item.state)"
            :icon="getStateIcon(item.state)"
            :size="item.isImportant ? 'large' : 'normal'"
            placement="top"
          >
            <el-card class="timeline-item-card" :class="getStateClass(item.state)">
              <div class="timeline-item-content">
                <div class="state-header">
                  <h5>{{ getStateTitle(item.state) }}</h5>
                  <el-tag
                    :type="getStateTagType(item.state)"
                    size="small"
                    effect="plain"
                  >
                    {{ item.state }}
                  </el-tag>
                </div>

                <div class="state-details">
                  <p>{{ getStateDescription(item) }}</p>

                  <!-- 卡牌信息 -->
                  <div v-if="item.cards && item.cards.length > 0" class="cards-info">
                    <span class="info-label">發牌：</span>
                    <div class="inline-cards">
                      <span
                        v-for="(card, cardIndex) in item.cards"
                        :key="`card-${cardIndex}`"
                        class="card-text"
                      >
                        {{ getCardText(card) }}
                      </span>
                    </div>
                  </div>

                  <!-- 點數信息 -->
                  <div v-if="item.scores" class="scores-info">
                    <span class="info-label">點數：</span>
                    <span v-if="item.scores.banker !== undefined" class="score">
                      莊家 {{ item.scores.banker }}
                    </span>
                    <span v-if="item.scores.player !== undefined" class="score">
                      閒家 {{ item.scores.player }}
                    </span>
                  </div>

                  <!-- 結果信息 -->
                  <div v-if="item.result" class="result-info">
                    <span class="info-label">結果：</span>
                    <el-tag :type="getResultTagType(item.result)" size="small">
                      {{ getResultText(item.result) }}
                    </el-tag>
                  </div>

                  <!-- 額外信息 -->
                  <div v-if="item.metadata" class="metadata-info">
                    <el-descriptions size="small" :column="2" border>
                      <el-descriptions-item
                        v-for="(value, key) in item.metadata"
                        :key="key"
                        :label="key"
                      >
                        {{ value }}
                      </el-descriptions-item>
                    </el-descriptions>
                  </div>
                </div>

                <!-- 持續時間 -->
                <div v-if="item.duration" class="duration-info">
                  <el-icon><Timer /></el-icon>
                  持續時間：{{ formatDuration(item.duration) }}
                </div>
              </div>
            </el-card>
          </el-timeline-item>
        </el-timeline>

        <!-- 水平時間軸 -->
        <div v-else class="horizontal-timeline">
          <div class="timeline-track">
            <div
              v-for="(item, index) in timelineData"
              :key="`h-timeline-${index}`"
              :class="['timeline-node', getStateClass(item.state)]"
              @click="selectTimelineItem(item, index)"
            >
              <div class="node-icon">
                <el-icon>
                  <component :is="getStateIcon(item.state)" />
                </el-icon>
              </div>
              <div class="node-label">{{ getStateTitle(item.state) }}</div>
              <div class="node-time">{{ formatTime(item.timestamp) }}</div>
            </div>
          </div>

          <!-- 選中項目詳情 -->
          <div v-if="selectedItem" class="selected-item-details">
            <el-card>
              <div class="detail-header">
                <h5>{{ getStateTitle(selectedItem.state) }}</h5>
                <span class="detail-time">{{ formatTimestamp(selectedItem.timestamp) }}</span>
              </div>
              <div class="detail-content">
                <p>{{ getStateDescription(selectedItem) }}</p>
                <!-- 這裡可以添加更多詳細信息 -->
              </div>
            </el-card>
          </div>
        </div>
      </div>

      <!-- 空狀態 -->
      <el-empty
        v-else
        description="暫無時間軸數據"
        :image-size="100"
      />

      <!-- 載入狀態 -->
      <div v-if="loading" class="loading-overlay">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>載入中...</span>
      </div>
    </el-card>

    <!-- 統計信息 -->
    <el-card v-if="showStats && timelineData.length > 0" class="stats-card" shadow="never">
      <template #header>
        <h5>時間軸統計</h5>
      </template>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-statistic title="總事件數" :value="timelineData.length" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="遊戲總時長" :value="totalDuration" suffix="秒" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="平均間隔" :value="averageInterval" suffix="秒" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="狀態變更" :value="stateChanges" />
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  Clock,
  Timer,
  VideoPlay,
  VideoPause,
  Loading,
  Flag,
  CircleCheck,
  Warning,
  InfoFilled,
  RefreshRight
} from '@element-plus/icons-vue'

// Props
const props = defineProps({
  // 遊戲局號
  roundId: {
    type: String,
    required: true
  },

  // 是否顯示統計信息
  showStats: {
    type: Boolean,
    default: true
  },

  // 自動刷新間隔(毫秒)
  refreshInterval: {
    type: Number,
    default: 5000
  },

  // 初始視圖模式
  initialViewMode: {
    type: String,
    default: 'vertical',
    validator: (value) => ['vertical', 'horizontal'].includes(value)
  }
})

// Emits
const emit = defineEmits(['state-selected', 'timeline-updated'])

// 響應式數據
const viewMode = ref(props.initialViewMode)
const timelineData = ref([])
const loading = ref(false)
const autoRefresh = ref(false)
const selectedItem = ref(null)
const refreshTimer = ref(null)

// 計算屬性
const totalDuration = computed(() => {
  if (timelineData.value.length < 2) return 0
  const first = timelineData.value[0]
  const last = timelineData.value[timelineData.value.length - 1]
  return Math.round((new Date(last.timestamp) - new Date(first.timestamp)) / 1000)
})

const averageInterval = computed(() => {
  if (timelineData.value.length < 2) return 0
  return Math.round(totalDuration.value / (timelineData.value.length - 1))
})

const stateChanges = computed(() => {
  let changes = 0
  for (let i = 1; i < timelineData.value.length; i++) {
    if (timelineData.value[i].state !== timelineData.value[i - 1].state) {
      changes++
    }
  }
  return changes
})

// 方法
const loadTimelineData = async () => {
  if (!props.roundId) return

  try {
    loading.value = true

    // 模擬API調用 (實際會調用後端API)
    const response = await mockApiGetTimeline(props.roundId)

    if (response.success) {
      timelineData.value = response.data
      emit('timeline-updated', response.data)
    } else {
      throw new Error(response.error.message)
    }
  } catch (error) {
    console.error('Timeline loading error:', error)
    ElMessage.error(`載入時間軸失敗：${error.message}`)
  } finally {
    loading.value = false
  }
}

// 模擬API獲取時間軸數據
const mockApiGetTimeline = async (roundId) => {
  await new Promise(resolve => setTimeout(resolve, 500))

  const mockData = [
    {
      timestamp: '2024-09-20T14:30:15.123Z',
      state: 'GAME_START',
      isImportant: true,
      metadata: { roundId, table: 'A1' }
    },
    {
      timestamp: '2024-09-20T14:30:18.456Z',
      state: 'DEALING_PLAYER',
      cards: [{ suit: 'HEARTS', rank: '7' }],
      metadata: { position: 'player1' }
    },
    {
      timestamp: '2024-09-20T14:30:20.789Z',
      state: 'DEALING_BANKER',
      cards: [{ suit: 'SPADES', rank: '10' }],
      metadata: { position: 'banker1' }
    },
    {
      timestamp: '2024-09-20T14:30:22.123Z',
      state: 'DEALING_PLAYER',
      cards: [{ suit: 'DIAMONDS', rank: '8' }],
      metadata: { position: 'player2' }
    },
    {
      timestamp: '2024-09-20T14:30:24.456Z',
      state: 'DEALING_BANKER',
      cards: [{ suit: 'CLUBS', rank: 'K' }],
      metadata: { position: 'banker2' }
    },
    {
      timestamp: '2024-09-20T14:30:26.789Z',
      state: 'CALCULATE_SCORES',
      scores: { banker: 0, player: 5 },
      duration: 1000
    },
    {
      timestamp: '2024-09-20T14:30:30.123Z',
      state: 'DEALING_PLAYER',
      cards: [{ suit: 'HEARTS', rank: '3' }],
      metadata: { position: 'player3', reason: '補牌規則' }
    },
    {
      timestamp: '2024-09-20T14:30:35.456Z',
      state: 'GAME_END',
      result: 'PLAYER',
      scores: { banker: 0, player: 8 },
      isImportant: true,
      duration: 20000
    }
  ]

  return {
    success: true,
    data: mockData
  }
}

const formatTimestamp = (timestamp) => {
  return new Date(timestamp).toLocaleString('zh-TW', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3
  })
}

const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleTimeString('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const formatDuration = (duration) => {
  if (duration < 1000) return `${duration}ms`
  return `${(duration / 1000).toFixed(1)}s`
}

const getStateTitle = (state) => {
  const titles = {
    'GAME_START': '遊戲開始',
    'DEALING_PLAYER': '閒家發牌',
    'DEALING_BANKER': '莊家發牌',
    'CALCULATE_SCORES': '計算點數',
    'THIRD_CARD_CHECK': '補牌判斷',
    'GAME_END': '遊戲結束',
    'GAME_CANCELLED': '遊戲取消',
    'ERROR': '系統錯誤'
  }
  return titles[state] || state
}

const getStateDescription = (item) => {
  const { state, metadata, scores, cards } = item

  switch (state) {
    case 'GAME_START':
      return `局號 ${metadata?.roundId} 在桌台 ${metadata?.table} 開始`
    case 'DEALING_PLAYER':
      return `為閒家發放第${metadata?.position?.slice(-1)}張牌`
    case 'DEALING_BANKER':
      return `為莊家發放第${metadata?.position?.slice(-1)}張牌`
    case 'CALCULATE_SCORES':
      return `計算當前點數：莊家 ${scores?.banker}，閒家 ${scores?.player}`
    case 'GAME_END':
      return `遊戲結束，結果：${getResultText(item.result)}`
    default:
      return metadata?.reason || '狀態更新'
  }
}

const getTimelineType = (state) => {
  const types = {
    'GAME_START': 'success',
    'DEALING_PLAYER': 'primary',
    'DEALING_BANKER': 'warning',
    'CALCULATE_SCORES': 'info',
    'GAME_END': 'success',
    'GAME_CANCELLED': 'danger',
    'ERROR': 'danger'
  }
  return types[state] || 'info'
}

const getStateIcon = (state) => {
  const icons = {
    'GAME_START': Flag,
    'DEALING_PLAYER': 'User',
    'DEALING_BANKER': 'Crown',
    'CALCULATE_SCORES': 'Calculator',
    'GAME_END': CircleCheck,
    'GAME_CANCELLED': Warning,
    'ERROR': Warning
  }
  return icons[state] || InfoFilled
}

const getStateClass = (state) => {
  return `state-${state.toLowerCase().replace(/_/g, '-')}`
}

const getStateTagType = (state) => {
  const types = {
    'GAME_START': 'success',
    'DEALING_PLAYER': 'primary',
    'DEALING_BANKER': 'warning',
    'CALCULATE_SCORES': 'info',
    'GAME_END': 'success',
    'GAME_CANCELLED': 'danger',
    'ERROR': 'danger'
  }
  return types[state] || ''
}

const getCardText = (card) => {
  if (!card.suit || !card.rank) return '?'

  const suits = {
    'SPADES': '♠',
    'HEARTS': '♥',
    'DIAMONDS': '♦',
    'CLUBS': '♣'
  }

  const ranks = {
    '1': 'A',
    '11': 'J',
    '12': 'Q',
    '13': 'K'
  }

  const suit = suits[card.suit] || card.suit
  const rank = ranks[card.rank] || card.rank

  return `${suit}${rank}`
}

const getResultText = (result) => {
  const texts = {
    'BANKER': '莊贏',
    'PLAYER': '閒贏',
    'TIE': '和局',
    'BANKER_PAIR': '莊對',
    'PLAYER_PAIR': '閒對'
  }
  return texts[result] || result
}

const getResultTagType = (result) => {
  const types = {
    'BANKER': 'danger',
    'PLAYER': 'primary',
    'TIE': 'warning'
  }
  return types[result] || 'info'
}

const selectTimelineItem = (item, index) => {
  selectedItem.value = item
  emit('state-selected', { item, index })
}

const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value

  if (autoRefresh.value) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
}

const startAutoRefresh = () => {
  if (refreshTimer.value) return

  refreshTimer.value = setInterval(() => {
    loadTimelineData()
  }, props.refreshInterval)
}

const stopAutoRefresh = () => {
  if (refreshTimer.value) {
    clearInterval(refreshTimer.value)
    refreshTimer.value = null
  }
}

// 監聽器
watch(() => props.roundId, (newRoundId) => {
  if (newRoundId) {
    loadTimelineData()
  }
}, { immediate: true })

// 生命週期
onMounted(() => {
  if (props.roundId) {
    loadTimelineData()
  }
})

onUnmounted(() => {
  stopAutoRefresh()
})
</script>

<style scoped>
.signal-timeline {
  max-width: 1200px;
  margin: 0 auto;
}

.timeline-card,
.stats-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h4,
.card-header h5 {
  margin: 0;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-controls {
  display: flex;
  gap: 10px;
  align-items: center;
}

/* 時間軸容器 */
.timeline-container {
  position: relative;
  min-height: 200px;
}

.timeline-container.vertical {
  padding: 20px 0;
}

/* 時間軸項目卡片 */
.timeline-item-card {
  margin: 0;
  border: none;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.timeline-item-content {
  padding: 0;
}

.state-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.state-header h5 {
  margin: 0;
  color: #303133;
}

.state-details {
  margin-bottom: 10px;
}

.state-details p {
  margin: 0 0 8px 0;
  color: #606266;
  line-height: 1.5;
}

/* 信息顯示 */
.cards-info,
.scores-info,
.result-info,
.duration-info {
  margin: 8px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9em;
}

.info-label {
  color: #909399;
  font-weight: 500;
  min-width: 50px;
}

.inline-cards {
  display: flex;
  gap: 4px;
}

.card-text {
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: monospace;
  font-weight: bold;
}

.score {
  margin-right: 10px;
}

.duration-info {
  color: #909399;
  border-top: 1px solid #e4e7ed;
  padding-top: 8px;
  margin-top: 10px;
}

/* 水平時間軸 */
.horizontal-timeline {
  padding: 20px 0;
}

.timeline-track {
  display: flex;
  overflow-x: auto;
  padding: 20px 0;
  gap: 20px;
  min-height: 120px;
  align-items: flex-start;
}

.timeline-node {
  flex-shrink: 0;
  text-align: center;
  cursor: pointer;
  padding: 10px;
  border-radius: 8px;
  transition: all 0.3s ease;
  min-width: 100px;
}

.timeline-node:hover {
  background-color: #f5f7fa;
  transform: translateY(-2px);
}

.node-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #409eff;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 8px;
  font-size: 20px;
}

.node-label {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
  font-size: 0.9em;
}

.node-time {
  color: #909399;
  font-size: 0.8em;
}

/* 選中項目詳情 */
.selected-item-details {
  margin-top: 20px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.detail-header h5 {
  margin: 0;
  color: #303133;
}

.detail-time {
  color: #909399;
  font-size: 0.9em;
}

.detail-content p {
  margin: 0;
  color: #606266;
  line-height: 1.5;
}

/* 狀態特定樣式 */
.state-game-start .node-icon {
  background: #67c23a;
}

.state-dealing-player .node-icon {
  background: #409eff;
}

.state-dealing-banker .node-icon {
  background: #e6a23c;
}

.state-game-end .node-icon {
  background: #67c23a;
}

.state-game-cancelled .node-icon,
.state-error .node-icon {
  background: #f56c6c;
}

/* 載入覆蓋層 */
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
  z-index: 10;
}

.loading-overlay .el-icon {
  font-size: 24px;
  color: #409eff;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }

  .header-controls {
    width: 100%;
    justify-content: space-between;
  }

  .timeline-track {
    gap: 10px;
  }

  .timeline-node {
    min-width: 80px;
  }

  .node-icon {
    width: 32px;
    height: 32px;
    font-size: 16px;
  }

  .cards-info,
  .scores-info,
  .result-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-timeline-item__timestamp) {
  color: #909399;
  font-size: 0.85em;
}

:deep(.el-timeline-item__icon) {
  width: 16px;
  height: 16px;
}

:deep(.el-card__body) {
  padding: 12px;
}

:deep(.el-descriptions__body .el-descriptions__table) {
  font-size: 0.85em;
}
</style>