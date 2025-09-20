<template>
  <div class="card-display">
    <!-- 單張卡牌顯示 -->
    <div v-if="!isMultipleCards" class="single-card">
      <div
        :class="[
          'playing-card',
          getSuitColor(card.suit),
          { 'card-unknown': !card.suit || !card.rank }
        ]"
        :style="{ width: cardSize + 'px', height: cardHeight + 'px' }"
      >
        <div v-if="card.suit && card.rank" class="card-content">
          <!-- 左上角 -->
          <div class="card-corner top-left">
            <div class="rank">{{ getRankDisplay(card.rank) }}</div>
            <div class="suit">{{ getSuitSymbol(card.suit) }}</div>
          </div>

          <!-- 中央花色 -->
          <div class="card-center">
            <div class="center-suit">{{ getSuitSymbol(card.suit) }}</div>
          </div>

          <!-- 右下角 (旋轉180度) -->
          <div class="card-corner bottom-right">
            <div class="rank">{{ getRankDisplay(card.rank) }}</div>
            <div class="suit">{{ getSuitSymbol(card.suit) }}</div>
          </div>
        </div>

        <!-- 未知卡牌背面 -->
        <div v-else class="card-back">
          <div class="card-pattern"></div>
          <div class="unknown-text">{{ unknownText }}</div>
        </div>
      </div>

      <!-- 卡牌標籤 -->
      <div v-if="showLabel" class="card-label">
        {{ label || getCardDescription(card) }}
      </div>
    </div>

    <!-- 多張卡牌顯示 -->
    <div v-else class="multiple-cards">
      <div class="cards-container">
        <div
          v-for="(cardItem, index) in cards"
          :key="`card-${index}`"
          :class="[
            'playing-card',
            getSuitColor(cardItem.suit),
            { 'card-unknown': !cardItem.suit || !cardItem.rank },
            { 'stacked': layout === 'stacked' }
          ]"
          :style="getCardStyle(index)"
        >
          <div v-if="cardItem.suit && cardItem.rank" class="card-content">
            <!-- 左上角 -->
            <div class="card-corner top-left">
              <div class="rank">{{ getRankDisplay(cardItem.rank) }}</div>
              <div class="suit">{{ getSuitSymbol(cardItem.suit) }}</div>
            </div>

            <!-- 中央花色 -->
            <div class="card-center">
              <div class="center-suit">{{ getSuitSymbol(cardItem.suit) }}</div>
            </div>

            <!-- 右下角 -->
            <div class="card-corner bottom-right">
              <div class="rank">{{ getRankDisplay(cardItem.rank) }}</div>
              <div class="suit">{{ getSuitSymbol(cardItem.suit) }}</div>
            </div>
          </div>

          <!-- 未知卡牌背面 -->
          <div v-else class="card-back">
            <div class="card-pattern"></div>
            <div class="unknown-text">{{ unknownText }}</div>
          </div>
        </div>
      </div>

      <!-- 多張卡牌標籤 -->
      <div v-if="showLabel" class="cards-label">
        {{ label || `${cards.length} 張卡牌` }}
      </div>

      <!-- 點數顯示 -->
      <div v-if="showTotal" class="cards-total">
        <el-tag :type="getTotalTagType()" size="large">
          總點數：{{ getCardsTotal() }}
        </el-tag>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

// Props
const props = defineProps({
  // 單張卡牌數據
  card: {
    type: Object,
    default: () => ({ suit: null, rank: null })
  },

  // 多張卡牌數據
  cards: {
    type: Array,
    default: () => []
  },

  // 卡牌尺寸
  cardSize: {
    type: Number,
    default: 80
  },

  // 佈局方式：horizontal（水平）、vertical（垂直）、stacked（堆疊）
  layout: {
    type: String,
    default: 'horizontal',
    validator: (value) => ['horizontal', 'vertical', 'stacked'].includes(value)
  },

  // 是否顯示標籤
  showLabel: {
    type: Boolean,
    default: false
  },

  // 自定義標籤文字
  label: {
    type: String,
    default: ''
  },

  // 是否顯示總點數
  showTotal: {
    type: Boolean,
    default: false
  },

  // 未知卡牌顯示文字
  unknownText: {
    type: String,
    default: '?'
  },

  // 卡牌間距
  spacing: {
    type: Number,
    default: 10
  }
})

// 計算屬性
const isMultipleCards = computed(() => {
  return Array.isArray(props.cards) && props.cards.length > 0
})

const cardHeight = computed(() => {
  return Math.round(props.cardSize * 1.4) // 標準撲克牌比例
})

// 方法
const getSuitSymbol = (suit) => {
  const symbols = {
    'SPADES': '♠',    // 黑桃
    'HEARTS': '♥',    // 紅心
    'DIAMONDS': '♦',  // 方塊
    'CLUBS': '♣'      // 梅花
  }
  return symbols[suit] || '?'
}

const getSuitColor = (suit) => {
  if (suit === 'HEARTS' || suit === 'DIAMONDS') {
    return 'red-suit'
  } else if (suit === 'SPADES' || suit === 'CLUBS') {
    return 'black-suit'
  }
  return 'unknown-suit'
}

const getRankDisplay = (rank) => {
  const displays = {
    '1': 'A',
    '11': 'J',
    '12': 'Q',
    '13': 'K'
  }
  return displays[rank] || rank
}

const getCardDescription = (card) => {
  if (!card.suit || !card.rank) return '未知卡牌'

  const suitNames = {
    'SPADES': '黑桃',
    'HEARTS': '紅心',
    'DIAMONDS': '方塊',
    'CLUBS': '梅花'
  }

  const rankNames = {
    '1': 'A',
    '11': 'J',
    '12': 'Q',
    '13': 'K'
  }

  const suitName = suitNames[card.suit] || card.suit
  const rankName = rankNames[card.rank] || card.rank

  return `${suitName}${rankName}`
}

const getCardStyle = (index) => {
  const baseStyle = {
    width: props.cardSize + 'px',
    height: cardHeight.value + 'px'
  }

  if (props.layout === 'horizontal') {
    return {
      ...baseStyle,
      marginRight: index < props.cards.length - 1 ? props.spacing + 'px' : '0'
    }
  } else if (props.layout === 'vertical') {
    return {
      ...baseStyle,
      marginBottom: index < props.cards.length - 1 ? props.spacing + 'px' : '0'
    }
  } else if (props.layout === 'stacked') {
    return {
      ...baseStyle,
      position: 'absolute',
      left: (index * 20) + 'px',
      top: (index * 5) + 'px',
      zIndex: index
    }
  }

  return baseStyle
}

const getCardValue = (rank) => {
  // 百家樂計分規則：A=1, 2-9=面值, 10/J/Q/K=0
  if (rank === '1') return 1  // A
  if (rank >= '2' && rank <= '9') return parseInt(rank)
  return 0  // 10, J, Q, K
}

const getCardsTotal = () => {
  if (!isMultipleCards.value) return 0

  const total = props.cards.reduce((sum, card) => {
    if (card.rank) {
      return sum + getCardValue(card.rank)
    }
    return sum
  }, 0)

  // 百家樂取個位數
  return total % 10
}

const getTotalTagType = () => {
  const total = getCardsTotal()
  if (total >= 8) return 'success'  // 天牌
  if (total >= 6) return 'warning'  // 較好
  return 'info'  // 一般
}
</script>

<style scoped>
.card-display {
  display: inline-block;
}

/* 單張卡牌容器 */
.single-card {
  text-align: center;
}

/* 多張卡牌容器 */
.multiple-cards {
  text-align: center;
}

.cards-container {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-start;
}

.cards-container.vertical {
  flex-direction: column;
  align-items: center;
}

.cards-container.stacked {
  display: block;
  position: relative;
  height: auto;
}

/* 撲克牌樣式 */
.playing-card {
  background: white;
  border: 2px solid #ddd;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  position: relative;
  font-family: 'Arial', sans-serif;
  font-weight: bold;
  user-select: none;
  transition: all 0.3s ease;
  cursor: default;
}

.playing-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.playing-card.stacked {
  position: absolute;
}

/* 卡牌內容 */
.card-content {
  width: 100%;
  height: 100%;
  position: relative;
}

/* 卡牌角落 */
.card-corner {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 0.7em;
  line-height: 1;
}

.card-corner.top-left {
  top: 6px;
  left: 6px;
}

.card-corner.bottom-right {
  bottom: 6px;
  right: 6px;
  transform: rotate(180deg);
}

.card-corner .rank {
  font-size: 1.2em;
  margin-bottom: 2px;
}

.card-corner .suit {
  font-size: 1em;
}

/* 中央花色 */
.card-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.center-suit {
  font-size: 2em;
  opacity: 0.8;
}

/* 花色顏色 */
.red-suit {
  color: #e74c3c;
}

.black-suit {
  color: #2c3e50;
}

.unknown-suit {
  color: #95a5a6;
}

/* 未知卡牌背面 */
.card-unknown {
  background: linear-gradient(45deg, #3498db, #2980b9);
  color: white;
  border-color: #2980b9;
}

.card-back {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: relative;
}

.card-pattern {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: repeating-linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.1) 0px,
    rgba(255, 255, 255, 0.1) 10px,
    transparent 10px,
    transparent 20px
  );
  border-radius: 6px;
}

.unknown-text {
  font-size: 2em;
  font-weight: bold;
  z-index: 1;
}

/* 標籤 */
.card-label,
.cards-label {
  margin-top: 8px;
  font-size: 0.9em;
  color: #606266;
  font-weight: 500;
}

.cards-total {
  margin-top: 8px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .card-corner {
    font-size: 0.6em;
  }

  .card-corner .rank {
    font-size: 1em;
  }

  .center-suit {
    font-size: 1.5em;
  }

  .unknown-text {
    font-size: 1.5em;
  }
}

/* 動畫效果 */
@keyframes cardFlip {
  0% { transform: rotateY(0deg); }
  50% { transform: rotateY(90deg); }
  100% { transform: rotateY(0deg); }
}

.playing-card.flip {
  animation: cardFlip 0.6s ease-in-out;
}

/* 特殊卡牌效果 */
.playing-card.highlight {
  border-color: #f39c12;
  box-shadow: 0 0 15px rgba(243, 156, 18, 0.5);
}

.playing-card.winner {
  border-color: #27ae60;
  box-shadow: 0 0 15px rgba(39, 174, 96, 0.5);
}
</style>