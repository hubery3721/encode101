import { ref } from 'vue'

export interface Toast {
  text: string
  type: 'ok' | 'err'
}

export const toast = ref<Toast | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

export const notify = (text: string, type: Toast['type'] = 'ok') => {
  toast.value = { text, type }
  clearTimeout(timer)
  timer = setTimeout(() => (toast.value = null), 2000)
}
