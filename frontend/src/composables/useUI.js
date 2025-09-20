import { ref, nextTick } from 'vue'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'

// 全局 UI 狀態
const globalLoading = ref(false)
const toastContainerRef = ref(null)
const confirmDialogRef = ref(null)

// Loading 管理
const loadingState = {
  instances: new Map(),
  globalInstance: null
}

// Toast 管理
export function useToast() {
  const showToast = (options) => {
    if (toastContainerRef.value) {
      return toastContainerRef.value.addToast(options)
    } else {
      // 降級到 Element Plus Message
      return ElMessage(options)
    }
  }

  const success = (message, options = {}) => {
    return showToast({
      type: 'success',
      message,
      ...options
    })
  }

  const warning = (message, options = {}) => {
    return showToast({
      type: 'warning',
      message,
      ...options
    })
  }

  const error = (message, options = {}) => {
    return showToast({
      type: 'error',
      message,
      duration: 6000,
      ...options
    })
  }

  const info = (message, options = {}) => {
    return showToast({
      type: 'info',
      message,
      ...options
    })
  }

  const clear = () => {
    if (toastContainerRef.value) {
      toastContainerRef.value.clearAll()
    }
  }

  return {
    showToast,
    success,
    warning,
    error,
    info,
    clear
  }
}

// Loading 管理
export function useLoading() {
  const showGlobalLoading = (text = '載入中...') => {
    globalLoading.value = true
    return () => {
      globalLoading.value = false
    }
  }

  const showLoading = (target, options = {}) => {
    const defaultOptions = {
      text: '載入中...',
      background: 'rgba(0, 0, 0, 0.7)',
      ...options
    }

    const instance = ElLoading.service({
      target,
      ...defaultOptions
    })

    const key = Symbol('loading')
    loadingState.instances.set(key, instance)

    return () => {
      instance.close()
      loadingState.instances.delete(key)
    }
  }

  const hideAllLoading = () => {
    globalLoading.value = false
    loadingState.instances.forEach(instance => {
      instance.close()
    })
    loadingState.instances.clear()
  }

  return {
    globalLoading,
    showGlobalLoading,
    showLoading,
    hideAllLoading
  }
}

// 確認對話框管理
export function useConfirm() {
  const confirm = async (options = {}) => {
    const defaultOptions = {
      title: '確認操作',
      message: '您確定要執行此操作嗎？',
      type: 'warning',
      confirmButtonText: '確認',
      cancelButtonText: '取消',
      ...options
    }

    if (confirmDialogRef.value) {
      return new Promise((resolve, reject) => {
        // 使用自定義確認對話框
        const dialog = confirmDialogRef.value

        // 設置對話框參數
        Object.assign(dialog, defaultOptions)

        // 設置事件處理器
        const handleConfirm = () => {
          dialog.removeEventListener('confirm', handleConfirm)
          dialog.removeEventListener('cancel', handleCancel)
          resolve(true)
        }

        const handleCancel = () => {
          dialog.removeEventListener('confirm', handleConfirm)
          dialog.removeEventListener('cancel', handleCancel)
          reject(new Error('用戶取消操作'))
        }

        dialog.addEventListener('confirm', handleConfirm)
        dialog.addEventListener('cancel', handleCancel)

        dialog.show()
      })
    } else {
      // 降級到 Element Plus MessageBox
      try {
        await ElMessageBox.confirm(
          defaultOptions.message,
          defaultOptions.title,
          {
            confirmButtonText: defaultOptions.confirmButtonText,
            cancelButtonText: defaultOptions.cancelButtonText,
            type: defaultOptions.type
          }
        )
        return true
      } catch {
        throw new Error('用戶取消操作')
      }
    }
  }

  const alert = async (message, title = '提示', options = {}) => {
    const defaultOptions = {
      confirmButtonText: '確定',
      type: 'info',
      ...options
    }

    try {
      await ElMessageBox.alert(message, title, defaultOptions)
      return true
    } catch {
      return false
    }
  }

  const prompt = async (message, title = '輸入', options = {}) => {
    const defaultOptions = {
      confirmButtonText: '確定',
      cancelButtonText: '取消',
      inputType: 'text',
      ...options
    }

    try {
      const { value } = await ElMessageBox.prompt(message, title, defaultOptions)
      return value
    } catch {
      throw new Error('用戶取消輸入')
    }
  }

  return {
    confirm,
    alert,
    prompt
  }
}

// 通用 UI 操作
export function useUI() {
  const toast = useToast()
  const loading = useLoading()
  const confirm = useConfirm()

  // 處理異步操作的通用方法
  const handleAsync = async (asyncFn, options = {}) => {
    const {
      loadingText = '處理中...',
      successMessage = '操作成功',
      errorMessage = '操作失敗',
      showLoading: shouldShowLoading = true,
      showSuccess = true,
      showError = true
    } = options

    let hideLoading = null

    try {
      if (shouldShowLoading) {
        hideLoading = loading.showGlobalLoading(loadingText)
      }

      const result = await asyncFn()

      if (showSuccess && successMessage) {
        toast.success(successMessage)
      }

      return result
    } catch (error) {
      console.error('異步操作失敗:', error)

      if (showError) {
        const message = error?.message || errorMessage
        toast.error(message)
      }

      throw error
    } finally {
      if (hideLoading) {
        hideLoading()
      }
    }
  }

  // 處理帶確認的操作
  const handleConfirmAction = async (action, confirmOptions = {}, asyncOptions = {}) => {
    try {
      await confirm.confirm(confirmOptions)
      return await handleAsync(action, asyncOptions)
    } catch (error) {
      if (error.message !== '用戶取消操作') {
        throw error
      }
    }
  }

  // 註冊全局組件引用
  const registerToastContainer = (ref) => {
    toastContainerRef.value = ref
  }

  const registerConfirmDialog = (ref) => {
    confirmDialogRef.value = ref
  }

  return {
    toast,
    loading,
    confirm,
    handleAsync,
    handleConfirmAction,
    registerToastContainer,
    registerConfirmDialog
  }
}

// 快捷方法
export const $toast = useToast()
export const $loading = useLoading()
export const $confirm = useConfirm()

// 便捷的全局方法
export const showToast = $toast.showToast
export const showSuccess = $toast.success
export const showWarning = $toast.warning
export const showError = $toast.error
export const showInfo = $toast.info

export const showLoading = $loading.showGlobalLoading
export const hideLoading = $loading.hideAllLoading

export const confirmAction = $confirm.confirm
export const alertMessage = $confirm.alert
export const promptInput = $confirm.prompt