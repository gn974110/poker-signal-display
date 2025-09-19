<template>
  <div class="game-form">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      :disabled="mode === 'view'"
    >
      <el-form-item label="遊戲名稱" prop="title">
        <el-input v-model="formData.title" placeholder="請輸入遊戲名稱" />
      </el-form-item>

      <el-form-item label="遊戲類型" prop="gameType">
        <el-select v-model="formData.gameType" placeholder="選擇遊戲類型">
          <el-option label="德州撲克" value="德州撲克" />
          <el-option label="奧馬哈撲克" value="奧馬哈撲克" />
          <el-option label="七張牌梭哈" value="七張牌梭哈" />
        </el-select>
      </el-form-item>

      <el-form-item label="玩家數量" prop="playerCount">
        <el-input-number
          v-model="formData.playerCount"
          :min="2"
          :max="10"
          controls-position="right"
        />
      </el-form-item>

      <el-form-item label="盲注" prop="blinds">
        <el-input v-model="formData.blinds" placeholder="例如: 10/20" />
      </el-form-item>

      <el-form-item label="遊戲結果" prop="result" v-if="mode !== 'create'">
        <el-radio-group v-model="formData.result">
          <el-radio label="win">勝利</el-radio>
          <el-radio label="lose">失敗</el-radio>
          <el-radio label="draw">平局</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="收益" prop="profit" v-if="mode !== 'create'">
        <el-input-number
          v-model="formData.profit"
          :precision="0"
          controls-position="right"
        />
      </el-form-item>

      <el-form-item label="時長(分鐘)" prop="duration">
        <el-input-number
          v-model="formData.durationMinutes"
          :min="1"
          controls-position="right"
        />
      </el-form-item>

      <el-form-item label="備註" prop="notes">
        <el-input
          v-model="formData.notes"
          type="textarea"
          :rows="3"
          placeholder="遊戲備註..."
        />
      </el-form-item>
    </el-form>

    <div class="form-actions" v-if="mode !== 'view'">
      <el-button type="primary" @click="handleSubmit" :loading="submitting">
        {{ mode === 'create' ? '創建' : '更新' }}
      </el-button>
      <el-button @click="handleCancel">取消</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

// Props
const props = defineProps({
  game: {
    type: Object,
    default: null
  },
  mode: {
    type: String,
    default: 'create', // 'create', 'edit', 'view'
    validator: (value) => ['create', 'edit', 'view'].includes(value)
  }
})

// Emits
const emit = defineEmits(['submit', 'cancel'])

// 響應式數據
const formRef = ref()
const submitting = ref(false)

const formData = reactive({
  title: '',
  gameType: '德州撲克',
  playerCount: 6,
  blinds: '',
  result: 'win',
  profit: 0,
  durationMinutes: 60,
  notes: ''
})

const formRules = {
  title: [
    { required: true, message: '請輸入遊戲名稱', trigger: 'blur' },
    { min: 2, max: 50, message: '遊戲名稱長度應為 2-50 個字符', trigger: 'blur' }
  ],
  gameType: [
    { required: true, message: '請選擇遊戲類型', trigger: 'change' }
  ],
  playerCount: [
    { required: true, message: '請輸入玩家數量', trigger: 'blur' },
    { type: 'number', min: 2, max: 10, message: '玩家數量應為 2-10', trigger: 'blur' }
  ],
  blinds: [
    { required: true, message: '請輸入盲注', trigger: 'blur' },
    { pattern: /^\d+\/\d+$/, message: '盲注格式應為 "小盲/大盲"，例如: 10/20', trigger: 'blur' }
  ],
  durationMinutes: [
    { required: true, message: '請輸入遊戲時長', trigger: 'blur' },
    { type: 'number', min: 1, message: '遊戲時長應大於 0', trigger: 'blur' }
  ]
}

// 方法
const initFormData = () => {
  if (props.game) {
    Object.assign(formData, {
      title: props.game.title || '',
      gameType: props.game.gameType || '德州撲克',
      playerCount: props.game.playerCount || 6,
      blinds: props.game.blinds || '',
      result: props.game.result || 'win',
      profit: props.game.profit || 0,
      durationMinutes: Math.floor((props.game.duration || 3600) / 60),
      notes: props.game.notes || ''
    })
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return

  try {
    const valid = await formRef.value.validate()
    if (!valid) return

    submitting.value = true

    // 準備提交數據
    const submitData = {
      ...formData,
      duration: formData.durationMinutes * 60 // 轉換為秒
    }

    // 移除不需要的字段
    delete submitData.durationMinutes

    emit('submit', submitData)

  } catch (error) {
    console.error('表單驗證失敗:', error)
    ElMessage.error('請檢查表單數據')
  } finally {
    submitting.value = false
  }
}

const handleCancel = () => {
  emit('cancel')
}

// 監聽 props 變化
watch(() => props.game, initFormData, { immediate: true })

// 組件掛載
onMounted(() => {
  initFormData()
})
</script>

<style scoped>
.game-form {
  padding: 20px 0;
}

.form-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .game-form {
    padding: 10px 0;
  }

  .form-actions {
    flex-direction: column;
  }
}
</style>