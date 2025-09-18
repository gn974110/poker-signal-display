import { defineStore } from 'pinia'
import { signalApi } from '@/services/api'

export const useSignalStore = defineStore('signal', {
  state: () => ({
    signals: [],
    currentSignal: null,
    statistics: null,
    lastUpdated: null
  }),

  getters: {
    activeSignals: (state) => state.signals.filter(signal => signal.status === 'active'),
    signalCount: (state) => state.signals.length,
    lastUpdateTime: (state) => state.lastUpdated
  },

  actions: {
    async fetchSignals() {
      try {
        const response = await signalApi.getSignals()
        this.signals = response.data
        this.lastUpdated = new Date()
        return response.data
      } catch (error) {
        console.error('Failed to fetch signals:', error)
        throw error
      }
    },

    async createSignal(signalData) {
      try {
        const response = await signalApi.createSignal(signalData)
        this.signals.push(response.data)
        return response.data
      } catch (error) {
        console.error('Failed to create signal:', error)
        throw error
      }
    },

    async updateSignal(id, signalData) {
      try {
        const response = await signalApi.updateSignal(id, signalData)
        const index = this.signals.findIndex(signal => signal.id === id)
        if (index !== -1) {
          this.signals[index] = response.data
        }
        return response.data
      } catch (error) {
        console.error('Failed to update signal:', error)
        throw error
      }
    },

    async deleteSignal(id) {
      try {
        await signalApi.deleteSignal(id)
        this.signals = this.signals.filter(signal => signal.id !== id)
      } catch (error) {
        console.error('Failed to delete signal:', error)
        throw error
      }
    },

    async fetchStatistics() {
      try {
        const response = await signalApi.getStatistics()
        this.statistics = response.data
        return response.data
      } catch (error) {
        console.error('Failed to fetch statistics:', error)
        throw error
      }
    },

    setCurrentSignal(signal) {
      this.currentSignal = signal
    },

    clearCurrentSignal() {
      this.currentSignal = null
    }
  }
})