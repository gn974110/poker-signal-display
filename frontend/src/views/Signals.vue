<template>
  <Layout @refresh="handleRefresh">
    <div class="signals-container">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>信號管理</span>
            <el-button type="primary" @click="showCreateDialog = true">
              新增信號
            </el-button>
          </div>
        </template>

        <div class="signals-content">
          <el-table
            v-loading="appStore.isLoading"
            :data="signalStore.signals"
            style="width: 100%"
            empty-text="暫無信號數據"
          >
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="type" label="類型" width="120" />
            <el-table-column prop="strength" label="強度" width="100">
              <template #default="scope">
                <el-tag :type="getStrengthType(scope.row.strength)">
                  {{ scope.row.strength }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="timestamp" label="時間" width="180">
              <template #default="scope">
                {{ formatDate(scope.row.timestamp) }}
              </template>
            </el-table-column>
            <el-table-column prop="status" label="狀態" width="100">
              <template #default="scope">
                <el-tag :type="getStatusType(scope.row.status)">
                  {{ scope.row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="描述" />
            <el-table-column label="操作" width="200">
              <template #default="scope">
                <el-button size="small" @click="editSignal(scope.row)">
                  編輯
                </el-button>
                <el-button
                  size="small"
                  type="danger"
                  @click="deleteSignal(scope.row.id)"
                >
                  刪除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-card>

      <!-- Create/Edit Signal Dialog -->
      <el-dialog
        v-model="showCreateDialog"
        :title="editingSignal ? '編輯信號' : '新增信號'"
        width="600px"
      >
        <el-form
          ref="signalFormRef"
          :model="signalForm"
          :rules="signalFormRules"
          label-width="80px"
        >
          <el-form-item label="類型" prop="type">
            <el-select v-model="signalForm.type" placeholder="請選擇信號類型">
              <el-option label="買入" value="buy" />
              <el-option label="賣出" value="sell" />
              <el-option label="持有" value="hold" />
            </el-select>
          </el-form-item>
          <el-form-item label="強度" prop="strength">
            <el-select v-model="signalForm.strength" placeholder="請選擇信號強度">
              <el-option label="弱" value="weak" />
              <el-option label="中" value="medium" />
              <el-option label="強" value="strong" />
            </el-select>
          </el-form-item>
          <el-form-item label="描述" prop="description">
            <el-input
              v-model="signalForm.description"
              type="textarea"
              :rows="3"
              placeholder="請輸入信號描述"
            />
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="resetForm">取消</el-button>
          <el-button type="primary" @click="saveSignal" :loading="saving">
            {{ editingSignal ? '更新' : '新增' }}
          </el-button>
        </template>
      </el-dialog>
    </div>
  </Layout>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import Layout from '@/components/Layout.vue'
import { useSignalStore } from '@/store/signal'
import { useAppStore } from '@/store/app'

const signalStore = useSignalStore()
const appStore = useAppStore()

const showCreateDialog = ref(false)
const editingSignal = ref(null)
const saving = ref(false)
const signalFormRef = ref()

const signalForm = reactive({
  type: '',
  strength: '',
  description: ''
})

const signalFormRules = {
  type: [
    { required: true, message: '請選擇信號類型', trigger: 'change' }
  ],
  strength: [
    { required: true, message: '請選擇信號強度', trigger: 'change' }
  ],
  description: [
    { required: true, message: '請輸入信號描述', trigger: 'blur' }
  ]
}

const getStrengthType = (strength) => {
  const types = {
    weak: 'info',
    medium: 'warning',
    strong: 'danger'
  }
  return types[strength] || 'info'
}

const getStatusType = (status) => {
  const types = {
    active: 'success',
    inactive: 'info',
    expired: 'warning'
  }
  return types[status] || 'info'
}

const formatDate = (timestamp) => {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleString('zh-TW')
}

const loadSignals = async () => {
  try {
    appStore.setLoading(true)
    await signalStore.fetchSignals()
  } catch (error) {
    appStore.setError('載入信號數據失敗')
    ElMessage.error('載入信號數據失敗')
  } finally {
    appStore.setLoading(false)
  }
}

const editSignal = (signal) => {
  editingSignal.value = signal
  Object.assign(signalForm, {
    type: signal.type,
    strength: signal.strength,
    description: signal.description
  })
  showCreateDialog.value = true
}

const saveSignal = async () => {
  if (!signalFormRef.value) return

  try {
    const valid = await signalFormRef.value.validate()
    if (!valid) return

    saving.value = true

    if (editingSignal.value) {
      await signalStore.updateSignal(editingSignal.value.id, signalForm)
      ElMessage.success('信號更新成功')
    } else {
      await signalStore.createSignal(signalForm)
      ElMessage.success('信號新增成功')
    }

    resetForm()
  } catch (error) {
    ElMessage.error(editingSignal.value ? '信號更新失敗' : '信號新增失敗')
  } finally {
    saving.value = false
  }
}

const deleteSignal = async (id) => {
  try {
    await ElMessageBox.confirm(
      '確定要刪除這個信號嗎？',
      '確認刪除',
      {
        confirmButtonText: '確定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await signalStore.deleteSignal(id)
    ElMessage.success('信號刪除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('信號刪除失敗')
    }
  }
}

const resetForm = () => {
  showCreateDialog.value = false
  editingSignal.value = null
  Object.assign(signalForm, {
    type: '',
    strength: '',
    description: ''
  })
  if (signalFormRef.value) {
    signalFormRef.value.resetFields()
  }
}

const handleRefresh = async () => {
  await loadSignals()
}

onMounted(() => {
  loadSignals()
})
</script>

<style scoped>
.signals-container {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.signals-content {
  margin-top: 20px;
}
</style>