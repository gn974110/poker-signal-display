import { defineStore } from 'pinia'

export const useAppStore = defineStore('app', {
  state: () => ({
    loading: false,
    error: null,
    theme: 'light'
  }),

  getters: {
    isLoading: (state) => state.loading,
    hasError: (state) => !!state.error,
    currentTheme: (state) => state.theme
  },

  actions: {
    setLoading(loading) {
      this.loading = loading
    },

    setError(error) {
      this.error = error
    },

    clearError() {
      this.error = null
    },

    setTheme(theme) {
      this.theme = theme
    }
  }
})