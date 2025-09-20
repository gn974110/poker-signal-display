import { onMounted, onUnmounted, ref, nextTick } from 'vue'

// 鍵盤事件管理
export function useKeyboard() {
  const keyboardListeners = ref(new Map())

  // 添加鍵盤監聽器
  const addKeyListener = (key, handler, options = {}) => {
    const {
      target = document,
      preventDefault = true,
      stopPropagation = false,
      once = false
    } = options

    const listener = (event) => {
      if (event.key === key || event.code === key) {
        if (preventDefault) event.preventDefault()
        if (stopPropagation) event.stopPropagation()

        handler(event)

        if (once) {
          removeKeyListener(key)
        }
      }
    }

    target.addEventListener('keydown', listener)
    keyboardListeners.value.set(key, { listener, target })

    return () => removeKeyListener(key)
  }

  // 移除鍵盤監聽器
  const removeKeyListener = (key) => {
    const listenerData = keyboardListeners.value.get(key)
    if (listenerData) {
      listenerData.target.removeEventListener('keydown', listenerData.listener)
      keyboardListeners.value.delete(key)
    }
  }

  // 清除所有監聽器
  const clearAllListeners = () => {
    keyboardListeners.value.forEach(({ listener, target }) => {
      target.removeEventListener('keydown', listener)
    })
    keyboardListeners.value.clear()
  }

  // 組件卸載時清理
  onUnmounted(() => {
    clearAllListeners()
  })

  return {
    addKeyListener,
    removeKeyListener,
    clearAllListeners
  }
}

// 焦點管理
export function useFocusManagement() {
  // 焦點陷阱
  const createFocusTrap = (container) => {
    if (!container) return null

    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable]'
    )

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    const trapFocus = (event) => {
      if (event.key === 'Tab') {
        if (event.shiftKey) {
          if (document.activeElement === firstElement) {
            event.preventDefault()
            lastElement.focus()
          }
        } else {
          if (document.activeElement === lastElement) {
            event.preventDefault()
            firstElement.focus()
          }
        }
      }
    }

    container.addEventListener('keydown', trapFocus)

    return () => {
      container.removeEventListener('keydown', trapFocus)
    }
  }

  // 自動聚焦
  const autoFocus = async (selector, container = document) => {
    await nextTick()
    const element = container.querySelector(selector)
    if (element) {
      element.focus()
    }
  }

  // 保存和恢復焦點
  const saveFocus = () => {
    return document.activeElement
  }

  const restoreFocus = (element) => {
    if (element && element.focus) {
      element.focus()
    }
  }

  return {
    createFocusTrap,
    autoFocus,
    saveFocus,
    restoreFocus
  }
}

// 觸摸手勢支援
export function useTouchGestures() {
  const touchStart = ref(null)
  const touchEnd = ref(null)

  // 最小滑動距離
  const minSwipeDistance = 50

  // 添加觸摸監聽器
  const addTouchListeners = (element, handlers = {}) => {
    const { onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, onTap, onLongPress } = handlers

    let longPressTimer = null
    let longPressed = false

    const handleTouchStart = (event) => {
      touchStart.value = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
        time: Date.now()
      }

      longPressed = false

      // 長按檢測
      if (onLongPress) {
        longPressTimer = setTimeout(() => {
          longPressed = true
          onLongPress(event)
        }, 500)
      }
    }

    const handleTouchEnd = (event) => {
      if (longPressTimer) {
        clearTimeout(longPressTimer)
      }

      if (longPressed) return

      touchEnd.value = {
        x: event.changedTouches[0].clientX,
        y: event.changedTouches[0].clientY,
        time: Date.now()
      }

      if (!touchStart.value || !touchEnd.value) return

      const deltaX = touchEnd.value.x - touchStart.value.x
      const deltaY = touchEnd.value.y - touchStart.value.y
      const deltaTime = touchEnd.value.time - touchStart.value.time

      // 判斷是否為點擊
      if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10 && deltaTime < 300) {
        if (onTap) {
          onTap(event)
        }
        return
      }

      // 判斷滑動方向
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // 水平滑動
        if (Math.abs(deltaX) > minSwipeDistance) {
          if (deltaX > 0 && onSwipeRight) {
            onSwipeRight(event)
          } else if (deltaX < 0 && onSwipeLeft) {
            onSwipeLeft(event)
          }
        }
      } else {
        // 垂直滑動
        if (Math.abs(deltaY) > minSwipeDistance) {
          if (deltaY > 0 && onSwipeDown) {
            onSwipeDown(event)
          } else if (deltaY < 0 && onSwipeUp) {
            onSwipeUp(event)
          }
        }
      }
    }

    const handleTouchMove = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer)
      }
    }

    element.addEventListener('touchstart', handleTouchStart, { passive: true })
    element.addEventListener('touchend', handleTouchEnd, { passive: true })
    element.addEventListener('touchmove', handleTouchMove, { passive: true })

    return () => {
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchend', handleTouchEnd)
      element.removeEventListener('touchmove', handleTouchMove)
      if (longPressTimer) {
        clearTimeout(longPressTimer)
      }
    }
  }

  return {
    addTouchListeners,
    touchStart,
    touchEnd
  }
}

// 響應式斷點檢測
export function useBreakpoints() {
  const breakpoints = {
    xs: 480,
    sm: 768,
    md: 992,
    lg: 1200,
    xl: 1920
  }

  const currentBreakpoint = ref('md')
  const windowWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1024)

  const updateBreakpoint = () => {
    const width = window.innerWidth
    windowWidth.value = width

    if (width < breakpoints.xs) {
      currentBreakpoint.value = 'xs'
    } else if (width < breakpoints.sm) {
      currentBreakpoint.value = 'sm'
    } else if (width < breakpoints.md) {
      currentBreakpoint.value = 'md'
    } else if (width < breakpoints.lg) {
      currentBreakpoint.value = 'lg'
    } else {
      currentBreakpoint.value = 'xl'
    }
  }

  // 檢查是否為移動設備
  const isMobile = ref(false)
  const isTablet = ref(false)
  const isDesktop = ref(false)

  const updateDeviceType = () => {
    const width = windowWidth.value
    isMobile.value = width < breakpoints.sm
    isTablet.value = width >= breakpoints.sm && width < breakpoints.lg
    isDesktop.value = width >= breakpoints.lg
  }

  onMounted(() => {
    updateBreakpoint()
    updateDeviceType()

    const handleResize = () => {
      updateBreakpoint()
      updateDeviceType()
    }

    window.addEventListener('resize', handleResize)

    onUnmounted(() => {
      window.removeEventListener('resize', handleResize)
    })
  })

  return {
    currentBreakpoint,
    windowWidth,
    isMobile,
    isTablet,
    isDesktop,
    breakpoints
  }
}

// 可訪問性工具
export function useAccessibility() {
  // 檢測是否啟用了螢幕閱讀器
  const isScreenReaderActive = ref(false)

  // 檢測是否偏好減少動畫
  const prefersReducedMotion = ref(false)

  // 檢測是否偏好高對比度
  const prefersHighContrast = ref(false)

  const checkAccessibilityPreferences = () => {
    if (typeof window === 'undefined') return

    // 檢測螢幕閱讀器（簡單方法）
    isScreenReaderActive.value = window.speechSynthesis !== undefined

    // 檢測動畫偏好
    if (window.matchMedia) {
      const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      prefersReducedMotion.value = reduceMotionQuery.matches

      reduceMotionQuery.addEventListener('change', (e) => {
        prefersReducedMotion.value = e.matches
      })

      // 檢測對比度偏好
      const highContrastQuery = window.matchMedia('(prefers-contrast: high)')
      prefersHighContrast.value = highContrastQuery.matches

      highContrastQuery.addEventListener('change', (e) => {
        prefersHighContrast.value = e.matches
      })
    }
  }

  onMounted(() => {
    checkAccessibilityPreferences()
  })

  return {
    isScreenReaderActive,
    prefersReducedMotion,
    prefersHighContrast
  }
}