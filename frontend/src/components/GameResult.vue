<template>
  <div class="game-result">
    <el-card class="result-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h4>
            <el-icon><Trophy /></el-icon>
            遊戲結果
          </h4>
          <div v-if="gameData.status" class="game-status">
            <el-tag :type="getStatusTagType(gameData.status)" effect="plain">
              {{ getStatusText(gameData.status) }}
            </el-tag>
          </div>
        </div>
      </template>

      <!-- 載入狀態 -->
      <div v-if="loading" class="loading-container">
        <el-icon class="is-loading"><Loading /></el-icon>
        <span>載入遊戲結果中...</span>
      </div>

      <!-- 遊戲結果內容 -->
      <div v-else-if="hasResult" class="result-content">
        <!-- 主要結果展示 -->
        <div class="main-result">
          <el-row :gutter="20">
            <!-- 莊家區域 -->
            <el-col :span="12">
              <div :class="['player-area', 'banker-area', { 'winner': isWinner('BANKER') }]">
                <div class="player-header">
                  <h3>
                    <el-icon><Crown /></el-icon>
                    莊家
                  </h3>
                  <div v-if="isWinner('BANKER')" class="winner-badge">
                    <el-icon><Check /></el-icon>
                    贏家
                  </div>
                </div>

                <!-- 莊家卡牌 -->
                <div class="cards-section">
                  <CardDisplay
                    v-if="gameData.bankerCards"
                    :cards="gameData.bankerCards"
                    layout="horizontal"
                    :show-total="true"
                    :card-size="60"
                    :spacing="8"
                  />
                  <div v-else class="no-cards">暫無卡牌資料</div>
                </div>

                <!-- 莊家點數 -->
                <div class="score-section">
                  <div class="score-display">
                    <span class="score-label">點數</span>
                    <span :class="['score-value', { 'winning-score': isWinner('BANKER') }]">
                      {{ gameData.bankerScore ?? '?' }}
                    </span>
                  </div>
                  <div v-if="gameData.bankerNatural" class="natural-indicator">
                    <el-tag type="warning" size="small">天牌</el-tag>
                  </div>
                </div>
              </div>
            </el-col>

            <!-- 閒家區域 -->
            <el-col :span="12">
              <div :class="['player-area', 'player-area-section', { 'winner': isWinner('PLAYER') }]">
                <div class="player-header">
                  <h3>
                    <el-icon><User /></el-icon>
                    閒家
                  </h3>
                  <div v-if="isWinner('PLAYER')" class="winner-badge">
                    <el-icon><Check /></el-icon>
                    贏家
                  </div>
                </div>

                <!-- 閒家卡牌 -->
                <div class="cards-section">
                  <CardDisplay
                    v-if="gameData.playerCards"
                    :cards="gameData.playerCards"
                    layout="horizontal"
                    :show-total="true"
                    :card-size="60"
                    :spacing="8"
                  />
                  <div v-else class="no-cards">暫無卡牌資料</div>
                </div>

                <!-- 閒家點數 -->
                <div class="score-section">
                  <div class="score-display">
                    <span class="score-label">點數</span>
                    <span :class="['score-value', { 'winning-score': isWinner('PLAYER') }]">
                      {{ gameData.playerScore ?? '?' }}
                    </span>
                  </div>
                  <div v-if="gameData.playerNatural" class="natural-indicator">
                    <el-tag type="warning" size="small">天牌</el-tag>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>

          <!-- VS 分隔符 -->
          <div class="vs-separator">
            <div class="vs-text">VS</div>
          </div>
        </div>

        <!-- 遊戲結果摘要 -->
        <div class="result-summary">
          <el-row :gutter="20">
            <el-col :span="8">
              <div class="summary-item">
                <span class="summary-label">遊戲結果</span>
                <el-tag
                  :type="getResultTagType(gameData.result)"
                  size="large"
                  effect="dark"
                >
                  {{ getResultText(gameData.result) }}
                </el-tag>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="summary-item">
                <span class="summary-label">遊戲時長</span>
                <span class="summary-value">{{ formatGameDuration() }}</span>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="summary-item">
                <span class="summary-label">局號</span>
                <span class="summary-value">{{ gameData.roundId || 'N/A' }}</span>
              </div>
            </el-col>
          </el-row>
        </div>

        <!-- 詳細統計 -->
        <div v-if="showDetails" class="detailed-stats">
          <el-divider content-position="left">詳細統計</el-divider>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-card class="stats-card" shadow="never">
                <template #header>
                  <h5>牌局統計</h5>
                </template>
                <el-descriptions :column="1" size="small" border>
                  <el-descriptions-item label="總發牌數">
                    {{ getTotalCardsCount() }}
                  </el-descriptions-item>
                  <el-descriptions-item label="補牌次數">
                    {{ getThirdCardsCount() }}
                  </el-descriptions-item>
                  <el-descriptions-item label="是否有對子">
                    {{ hasPair() ? '是' : '否' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="遊戲類型">
                    {{ getGameType() }}
                  </el-descriptions-item>
                </el-descriptions>
              </el-card>
            </el-col>
            <el-col :span="12">
              <el-card class="stats-card" shadow="never">
                <template #header>
                  <h5>時間統計</h5>
                </template>
                <el-descriptions :column="1" size="small" border>
                  <el-descriptions-item label="開始時間">
                    {{ formatTime(gameData.startTime) }}
                  </el-descriptions-item>
                  <el-descriptions-item label="結束時間">
                    {{ formatTime(gameData.endTime) }}
                  </el-descriptions-item>
                  <el-descriptions-item label="發牌耗時">
                    {{ calculateDealingTime() }}
                  </el-descriptions-item>
                  <el-descriptions-item label="判定耗時">
                    {{ calculateJudgmentTime() }}
                  </el-descriptions-item>
                </el-descriptions>
              </el-card>
            </el-col>
          </el-row>
        </div>

        <!-- 操作按鈕 -->
        <div class="action-buttons">
          <el-button @click="toggleDetails">
            {{ showDetails ? '隱藏詳情' : '顯示詳情' }}
          </el-button>
          <el-button type="primary" @click="viewTimeline">
            查看時間軸
          </el-button>
          <el-button @click="refreshResult">
            <el-icon><RefreshRight /></el-icon>
            刷新結果
          </el-button>
        </div>
      </div>

      <!-- 無結果狀態 -->
      <el-empty
        v-else
        description="暫無遊戲結果"
        :image-size="100"
      >
        <el-button type="primary" @click="refreshResult">
          重新載入
        </el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import {
  Trophy,
  Crown,
  User,
  Check,
  Loading,
  RefreshRight
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import CardDisplay from './CardDisplay.vue'

// Props
const props = defineProps({
  // 遊戲局號
  roundId: {
    type: String,
    required: true
  },

  // 是否自動載入
  autoLoad: {
    type: Boolean,
    default: true
  }
})

// Emits
const emit = defineEmits(['result-loaded', 'view-timeline'])

// 響應式數據
const loading = ref(false)
const showDetails = ref(false)
const gameData = ref({
  roundId: '',
  status: '',
  result: '',
  bankerScore: null,
  playerScore: null,
  bankerCards: [],
  playerCards: [],
  bankerNatural: false,
  playerNatural: false,
  startTime: null,
  endTime: null,
  dealingEvents: [],
  metadata: {}
})

// 計算屬性
const hasResult = computed(() => {
  return gameData.value.result && (
    gameData.value.bankerScore !== null ||
    gameData.value.playerScore !== null
  )
})

// 方法
const loadGameResult = async () => {
  if (!props.roundId) return

  try {
    loading.value = true

    // 模擬API調用 (實際會調用後端API)
    const response = await mockApiGetGameResult(props.roundId)

    if (response.success) {
      gameData.value = { ...gameData.value, ...response.data }
      emit('result-loaded', response.data)
    } else {
      throw new Error(response.error.message)
    }
  } catch (error) {
    console.error('Game result loading error:', error)
    ElMessage.error(`載入遊戲結果失敗：${error.message}`)
  } finally {
    loading.value = false
  }
}

// 模擬API獲取遊戲結果
const mockApiGetGameResult = async (roundId) => {
  await new Promise(resolve => setTimeout(resolve, 800))

  const mockData = {
    roundId: roundId,
    status: 'COMPLETED',
    result: 'PLAYER',
    bankerScore: 6,
    playerScore: 8,
    bankerCards: [
      { suit: 'SPADES', rank: '10' },
      { suit: 'CLUBS', rank: 'K' },
      { suit: 'HEARTS', rank: '6' }
    ],
    playerCards: [
      { suit: 'HEARTS', rank: '7' },
      { suit: 'DIAMONDS', rank: '8' },
      { suit: 'HEARTS', rank: '3' }
    ],
    bankerNatural: false,
    playerNatural: false,
    startTime: '2024-09-20T14:30:15.123Z',
    endTime: '2024-09-20T14:30:35.456Z',
    dealingEvents: [
      { timestamp: '2024-09-20T14:30:18.456Z', type: 'DEALING_PLAYER', position: 1 },
      { timestamp: '2024-09-20T14:30:20.789Z', type: 'DEALING_BANKER', position: 1 },
      { timestamp: '2024-09-20T14:30:22.123Z', type: 'DEALING_PLAYER', position: 2 },
      { timestamp: '2024-09-20T14:30:24.456Z', type: 'DEALING_BANKER', position: 2 },
      { timestamp: '2024-09-20T14:30:30.123Z', type: 'DEALING_PLAYER', position: 3 }
    ],
    metadata: {
      table: 'A1',
      dealer: 'System',
      gameType: 'BACCARAT'
    }
  }

  return {
    success: true,
    data: mockData
  }
}

const isWinner = (side) => {
  if (!gameData.value.result) return false
  return gameData.value.result === side
}

const getStatusText = (status) => {
  const texts = {
    'PENDING': '進行中',
    'DEALING': '發牌中',
    'CALCULATING': '計算中',
    'COMPLETED': '已完成',
    'CANCELLED': '已取消',
    'ERROR': '錯誤'
  }
  return texts[status] || status
}

const getStatusTagType = (status) => {
  const types = {
    'PENDING': 'warning',
    'DEALING': 'primary',
    'CALCULATING': 'info',
    'COMPLETED': 'success',
    'CANCELLED': 'danger',
    'ERROR': 'danger'
  }
  return types[status] || 'info'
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
    'TIE': 'warning',
    'BANKER_PAIR': 'danger',
    'PLAYER_PAIR': 'primary'
  }
  return types[result] || 'info'
}

const formatGameDuration = () => {
  if (!gameData.value.startTime || !gameData.value.endTime) return 'N/A'

  const start = new Date(gameData.value.startTime)
  const end = new Date(gameData.value.endTime)
  const duration = Math.round((end - start) / 1000)

  return `${duration} 秒`
}

const formatTime = (timestamp) => {
  if (!timestamp) return 'N/A'
  return new Date(timestamp).toLocaleString('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const getTotalCardsCount = () => {
  const bankerCards = gameData.value.bankerCards?.length || 0
  const playerCards = gameData.value.playerCards?.length || 0
  return bankerCards + playerCards
}

const getThirdCardsCount = () => {
  const bankerThird = (gameData.value.bankerCards?.length || 0) > 2 ? 1 : 0
  const playerThird = (gameData.value.playerCards?.length || 0) > 2 ? 1 : 0
  return bankerThird + playerThird
}

const hasPair = () => {
  // 檢查是否有對子（前兩張牌相同點數）
  const bankerCards = gameData.value.bankerCards || []
  const playerCards = gameData.value.playerCards || []

  const hasBankerPair = bankerCards.length >= 2 && bankerCards[0].rank === bankerCards[1].rank
  const hasPlayerPair = playerCards.length >= 2 && playerCards[0].rank === playerCards[1].rank

  return hasBankerPair || hasPlayerPair
}

const getGameType = () => {
  return gameData.value.metadata?.gameType || '百家樂'
}

const calculateDealingTime = () => {
  if (!gameData.value.dealingEvents || gameData.value.dealingEvents.length < 2) return 'N/A'

  const firstDealing = new Date(gameData.value.dealingEvents[0].timestamp)
  const lastDealing = new Date(gameData.value.dealingEvents[gameData.value.dealingEvents.length - 1].timestamp)
  const duration = Math.round((lastDealing - firstDealing) / 1000)

  return `${duration} 秒`
}

const calculateJudgmentTime = () => {
  if (!gameData.value.dealingEvents || !gameData.value.endTime) return 'N/A'

  const lastDealing = new Date(gameData.value.dealingEvents[gameData.value.dealingEvents.length - 1].timestamp)
  const gameEnd = new Date(gameData.value.endTime)
  const duration = Math.round((gameEnd - lastDealing) / 1000)

  return `${duration} 秒`
}

const toggleDetails = () => {
  showDetails.value = !showDetails.value
}

const viewTimeline = () => {
  emit('view-timeline', gameData.value.roundId)
}

const refreshResult = () => {
  loadGameResult()
}

// 監聽器
watch(() => props.roundId, (newRoundId) => {
  if (newRoundId && props.autoLoad) {
    loadGameResult()
  }
}, { immediate: true })

// 生命週期
onMounted(() => {
  if (props.roundId && props.autoLoad) {
    loadGameResult()
  }
})
</script>

<style scoped>
.game-result {
  max-width: 1200px;
  margin: 0 auto;
}

.result-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h4 {
  margin: 0;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.game-status .el-tag {
  font-size: 0.9em;
}

/* 載入狀態 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 40px 0;
  color: #909399;
}

.loading-container .el-icon {
  font-size: 24px;
  color: #409eff;
}

/* 主要結果區域 */
.main-result {
  position: relative;
  margin-bottom: 30px;
}

.player-area {
  background: #f8f9fa;
  border: 2px solid #e9ecef;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  transition: all 0.3s ease;
  position: relative;
}

.player-area.winner {
  background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%);
  border-color: #28a745;
  box-shadow: 0 4px 15px rgba(40, 167, 69, 0.2);
}

.banker-area {
  background: #fff3cd;
  border-color: #ffeaa7;
}

.banker-area.winner {
  background: linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%);
  border-color: #f39c12;
  box-shadow: 0 4px 15px rgba(243, 156, 18, 0.2);
}

.player-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.player-header h3 {
  margin: 0;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.winner-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #28a745;
  font-weight: bold;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.7; }
  100% { opacity: 1; }
}

/* 卡牌區域 */
.cards-section {
  margin-bottom: 20px;
  min-height: 100px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.no-cards {
  color: #909399;
  font-style: italic;
}

/* 點數區域 */
.score-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.score-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.score-label {
  color: #606266;
  font-size: 0.9em;
  font-weight: 500;
}

.score-value {
  font-size: 3em;
  font-weight: bold;
  color: #303133;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.score-value.winning-score {
  color: #28a745;
  animation: glow 2s infinite;
}

@keyframes glow {
  0% { text-shadow: 0 0 5px rgba(40, 167, 69, 0.5); }
  50% { text-shadow: 0 0 20px rgba(40, 167, 69, 0.8), 0 0 30px rgba(40, 167, 69, 0.6); }
  100% { text-shadow: 0 0 5px rgba(40, 167, 69, 0.5); }
}

.natural-indicator {
  margin-top: 5px;
}

/* VS 分隔符 */
.vs-separator {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 10;
}

.vs-text {
  background: white;
  border: 3px solid #e9ecef;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.2em;
  color: #303133;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 結果摘要 */
.result-summary {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

.summary-item {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-label {
  color: #606266;
  font-size: 0.9em;
  font-weight: 500;
}

.summary-value {
  font-size: 1.1em;
  font-weight: bold;
  color: #303133;
}

/* 詳細統計 */
.detailed-stats {
  margin-bottom: 20px;
}

.stats-card {
  border: none;
}

.stats-card .el-card__header {
  background: #f5f7fa;
  padding: 12px 16px;
}

.stats-card h5 {
  margin: 0;
  color: #303133;
  font-size: 1em;
}

/* 操作按鈕 */
.action-buttons {
  text-align: center;
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .main-result .el-col {
    margin-bottom: 20px;
  }

  .vs-separator {
    position: static;
    transform: none;
    text-align: center;
    margin: 20px 0;
  }

  .vs-text {
    margin: 0 auto;
  }

  .player-area {
    padding: 15px;
  }

  .score-value {
    font-size: 2.5em;
  }

  .result-summary .el-col {
    margin-bottom: 15px;
  }

  .action-buttons {
    flex-direction: column;
    align-items: center;
  }

  .action-buttons .el-button {
    width: 200px;
  }
}

/* Element Plus 樣式覆蓋 */
:deep(.el-descriptions__body .el-descriptions__table) {
  font-size: 0.9em;
}

:deep(.el-descriptions__label) {
  color: #606266;
  font-weight: 500;
}

:deep(.el-card__body) {
  padding: 16px;
}

:deep(.el-divider__text) {
  color: #303133;
  font-weight: 500;
}
</style>