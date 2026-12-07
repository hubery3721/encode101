<template>
  <div class="page">
    <header class="top">
      <div class="brand">
        <svg class="logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
          <rect width="32" height="32" rx="8" fill="var(--accent)" />
          <g fill="none" stroke="var(--bg)" stroke-width="2">
            <rect x="6" y="8" width="20" height="16" rx="3.5" />
            <rect x="10" y="12" width="12" height="8" rx="2.5" />
          </g>
          <rect x="14" y="15" width="4" height="2" rx="1" fill="var(--bg)" />
        </svg>
        <span class="name">encode101</span>
      </div>
      <div class="lang">
        <button :class="{ on: lang === 'en' }" @click="setLang('en')">EN</button>
        <button :class="{ on: lang === 'zh' }" @click="setLang('zh')">中文</button>
      </div>
    </header>

    <section class="hero">
      <h1 v-html="t.tagline"></h1>
      <p>{{ t.sub }}</p>
    </section>

    <div class="bench">
      <EncodePanel @send="sendToParser" />

      <section ref="parserRef" class="panel">
        <div class="panel-head">
          <h2>{{ t.parseTitle }}</h2>
          <span class="hint">{{ t.parseHint }}</span>
        </div>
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
    </div>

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
import EncodePanel from './components/EncodePanel.vue'
import { parseUrl, rebuild } from './core/parser'
import { EDIT_CTX } from './core/editCtx'
import { lang, setLang, t } from './i18n'
import { notify, toast } from './notify'

const SAMPLE =
  'myapp://webview?title=Spring%20Sale&url=https%3A%2F%2Fshop.example.com%2Factivity%3Fredirect%3D%252Fpages%252Fvip%252Findex%253Ftrack%253D%25257B%252522source%252522%25253A%252522banner%252522%25257D%26channel%3Dpush%26lang%3Den%23rules'

const MAX_HISTORY = 50

const input = ref('')
const parsed = computed(() => (input.value.trim() ? parseUrl(input.value) : null))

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

const parserRef = ref<HTMLElement>()
const sendToParser = (value: string) => {
  input.value = value
  if (window.matchMedia('(max-width: 1000px)').matches) {
    parserRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  notify(t.value.sent)
}

provide(EDIT_CTX, { editing, highlight, commit })
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 1280px;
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

.hero {
  padding: 8px 0 4px;
}
.hero h1 {
  margin: 12px 0 10px;
  font-family: var(--serif);
  font-size: clamp(32px, 6vw, 52px);
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -0.015em;
}
.hero h1 :deep(em) {
  color: var(--accent);
  font-style: italic;
}
.hero p {
  max-width: 720px;
  margin: 0;
  color: var(--text-light);
  font-size: 16px;
  line-height: 1.6;
}




.bench {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 20px;
  align-items: start;
}
@media (max-width: 1000px) {
  .bench {
    grid-template-columns: minmax(0, 1fr);
  }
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
