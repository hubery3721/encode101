<template>
  <div class="page">
    <header class="top">
      <div class="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        <span class="name">encode101</span>
      </div>
      <div class="lang">
        <button :class="{ on: lang === 'en' }" @click="setLang('en')">EN</button>
        <button :class="{ on: lang === 'zh' }" @click="setLang('zh')">中文</button>
      </div>
    </header>

    <section class="hero">
      <h1>{{ t.tagline }}</h1>
      <p>{{ t.sub }}</p>
    </section>

    <section class="panel">
      <textarea
        v-model="input"
        class="code-input"
        :class="{ flash }"
        spellcheck="false"
        :placeholder="t.placeholder"
      ></textarea>
      <div class="btns">
        <button class="btn" :disabled="!input.trim()" @click="copy">{{ t.copy }}</button>
        <button class="btn" :disabled="!history.length" @click="undo">{{ t.undo }}</button>
        <button class="btn" @click="input = SAMPLE">{{ t.sample }}</button>
        <button class="btn" @click="input = ''">{{ t.clear }}</button>
      </div>

      <div v-if="parsed" class="result">
        <div class="status">
          <template v-if="parsed.issues.length">
            <span v-for="(w, i) in parsed.issues" :key="i" class="warn">{{ t.issue(w) }}</span>
            <span class="edit-warn">{{ t.editWarn }}</span>
          </template>
          <span v-else class="ok">{{ t.ok(parsed.maxDepth) }}</span>
        </div>
        <LayerView :layer="parsed.root" />
      </div>
      <p v-else class="hint">{{ t.empty }}</p>
    </section>

    <footer class="foot">
      <span>🔒 {{ t.privacy }}</span>
      <a href="https://github.com/hubery3721/encode101" target="_blank" rel="noopener">GitHub</a>
    </footer>

    <Transition name="toast">
      <div v-if="toast" class="toast" :class="toast.type">{{ toast.text }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue'
import LayerView from './components/LayerView.vue'
import { parseUrl, rebuild } from './core/parser'
import { EDIT_CTX } from './core/editCtx'
import { lang, setLang, t } from './i18n'

const SAMPLE =
  'myapp://webview?title=Spring%20Sale&url=https%3A%2F%2Fshop.example.com%2Factivity%3Fredirect%3D%252Fpages%252Fvip%252Findex%253Ftrack%253D%25257B%252522source%252522%25253A%252522banner%252522%25257D%26channel%3Dpush%26lang%3Den%23rules'

const MAX_HISTORY = 50

const input = ref(SAMPLE)
const parsed = computed(() => (input.value.trim() ? parseUrl(input.value) : null))

// ---- toast ----
const toast = ref<{ text: string; type: 'ok' | 'err' } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | undefined
const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
  toast.value = { text, type }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = null), 2000)
}

// ---- edit a value, re-encode back into the URL ----
const editing = ref<string | null>(null)
const highlight = ref<string | null>(null)
const history = ref<string[]>([])
const flash = ref(false)
let selfUpdate = false
let flashTimer: ReturnType<typeof setTimeout> | undefined

// The input was changed by hand: highlight, editor and undo history are stale
watch(input, () => {
  if (selfUpdate) {
    selfUpdate = false
    return
  }
  editing.value = null
  highlight.value = null
  history.value = []
})

const setInput = (value: string) => {
  selfUpdate = value !== input.value
  input.value = value
  flash.value = true
  clearTimeout(flashTimer)
  flashTimer = setTimeout(() => (flash.value = false), 1200)
}

const commit = (field: string, raw: string): boolean => {
  const root = parsed.value?.root
  if (!root) return false
  let value = raw.replace(/[\r\n]+/g, '').trim()
  if (field.endsWith('|json')) {
    try {
      value = JSON.stringify(JSON.parse(value))
    } catch {
      notify(t.value.badJson, 'err')
      return false
    }
  }
  const next = rebuild(root, field, value)
  editing.value = null
  if (next === input.value) return true
  history.value.push(input.value)
  if (history.value.length > MAX_HISTORY) history.value.shift()
  setInput(next)
  highlight.value = field
  notify(t.value.edited)
  return true
}

const undo = () => {
  const last = history.value.pop()
  if (last === undefined) return
  setInput(last)
  editing.value = null
  highlight.value = null
  notify(t.value.undone)
}

const copy = () => {
  const text = input.value.trim()
  if (!text) return
  navigator.clipboard
    .writeText(text)
    .then(() => notify(t.value.copied))
    .catch(() => notify(t.value.copyFailed, 'err'))
}

provide(EDIT_CTX, { editing, highlight, commit })
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 920px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 16px 16px 24px;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}
.name {
  font-family: var(--mono);
  font-size: 18px;
  font-weight: 700;
}
.lang {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 6px;
}
.lang button {
  padding: 4px 10px;
  border: none;
  background: transparent;
  color: var(--text-light);
  font-size: 12px;
  cursor: pointer;
}
.lang button.on {
  background: var(--accent);
  color: #fff;
}

.hero h1 {
  margin: 12px 0 8px;
  font-size: clamp(26px, 5vw, 38px);
  letter-spacing: -0.02em;
}
.hero p {
  margin: 0;
  color: var(--text-light);
  font-size: 15px;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}

.code-input {
  width: 100%;
  min-height: 110px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.6;
  word-break: break-all;
  resize: vertical;
  outline: none;
  transition:
    border-color 0.2s,
    box-shadow 0.4s;
}
.code-input:focus {
  border-color: var(--accent);
}
.code-input.flash {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.result {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.status {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
}
.ok {
  color: var(--ok);
}
.warn {
  color: var(--danger);
}
.edit-warn {
  color: var(--text-light);
}
.hint {
  margin: 0;
  color: var(--text-light);
  font-size: 13px;
}

.foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  color: var(--text-light);
  font-size: 13px;
}
.foot a {
  color: var(--accent);
}

.toast {
  position: fixed;
  top: 20px;
  left: 50%;
  z-index: 10;
  padding: 8px 16px;
  border-radius: 8px;
  background: var(--text);
  color: var(--bg);
  font-size: 13px;
  transform: translateX(-50%);
}
.toast.err {
  background: var(--danger);
  color: #fff;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px);
}
</style>
