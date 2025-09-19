import { createPinia } from 'pinia'
import { useSignalStore } from './signal'
import { useAppStore } from './app'
import { useGameStore } from './game'

const pinia = createPinia()

export { useSignalStore, useAppStore, useGameStore }
export default pinia