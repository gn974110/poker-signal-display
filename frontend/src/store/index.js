import { createPinia } from 'pinia'
import { useSignalStore } from './signal'
import { useAppStore } from './app'

const pinia = createPinia()

export { useSignalStore, useAppStore }
export default pinia