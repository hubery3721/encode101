<template>
  <section class="panel">
    <div class="panel-head">
      <h2>{{ t.encTitle }}</h2>
      <span class="hint">{{ t.encHint }}</span>
    </div>
    <textarea
      ref="encRef"
      v-model="value"
      class="code-input tall"
      spellcheck="false"
      :placeholder="t.encPlaceholder"
    ></textarea>
    <div class="btns">
      <button class="btn primary" @click="transform('encode')">{{ t.encode }}</button>
      <button class="btn primary" @click="transform('decode')">{{ t.decode }}</button>
      <button class="btn" :disabled="!history.length" @click="undo">{{ t.undo }}</button>
      <button class="btn" :disabled="!value" @click="copy">{{ t.copy }}</button>
      <button class="btn" :disabled="!value.trim()" @click="emit('send', value)">
        {{ t.sendToParser }}
      </button>
      <button class="btn" @click="clear">{{ t.clear }}</button>
    </div>
    <div class="tip">
      <div class="tip-title">💡 {{ t.tipTitle }}</div>
      <ol class="tip-steps">
        <li v-for="(s, i) in t.tipSteps" :key="i">
          <span class="step" :class="`s${i + 1}`">{{ i + 1 }}</span>
          <span v-html="s"></span>
        </li>
      </ol>
      <div class="tip-foot" v-html="t.tipFoot"></div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { safeDecode } from '../core/parser'
import { notify } from '../notify'
import { t } from '../i18n'

const emit = defineEmits<{ send: [value: string] }>()

const SAMPLE =
  'https://shop.example.com/activity?redirect=/pages/vip/index?track={"source":"banner"}&channel=push'
const MAX_HISTORY = 50

interface Snapshot {
  value: string
  start: number
  end: number
}

const encRef = ref<HTMLTextAreaElement>()
const value = ref(SAMPLE)
const history = ref<Snapshot[]>([])

const pushHistory = () => {
  const el = encRef.value
  history.value.push({
    value: value.value,
    start: el?.selectionStart ?? 0,
    end: el?.selectionEnd ?? 0,
  })
  if (history.value.length > MAX_HISTORY) history.value.shift()
}

const select = (start: number, end: number) => {
  nextTick(() => {
    const el = encRef.value
    if (!el) return
    el.focus()
    el.setSelectionRange(start, end)
  })
}

/** With a selection only that part is transformed (and stays selected), otherwise the whole text */
const transform = (type: 'encode' | 'decode') => {
  const el = encRef.value
  if (!el) return
  const fn = type === 'encode' ? encodeURIComponent : safeDecode
  const { selectionStart: start, selectionEnd: end } = el
  const text = value.value
  pushHistory()
  if (start !== end) {
    const out = fn(text.slice(start, end))
    value.value = text.slice(0, start) + out + text.slice(end)
    select(start, start + out.length)
    notify(t.value.transformed(type, true))
  } else {
    value.value = fn(text)
    notify(t.value.transformed(type, false))
  }
}

const undo = () => {
  const last = history.value.pop()
  if (!last) return
  value.value = last.value
  select(last.start, last.end)
  notify(t.value.stepUndone)
}

const clear = () => {
  if (value.value) pushHistory()
  value.value = ''
  encRef.value?.focus()
}

const copy = () => {
  navigator.clipboard
    .writeText(value.value)
    .then(() => notify(t.value.copied))
    .catch(() => {
      encRef.value?.select()
      notify(t.value.copyFailed, 'err')
    })
}
</script>

<style scoped>
.tall {
  min-height: 160px;
}

.tip {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-light);
  font-size: 13px;
  line-height: 1.6;
}
.tip :deep(b) {
  color: var(--text);
}
.tip-title {
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
}
.tip-steps {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tip-steps li {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.step {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}
.s1 {
  background: var(--l4);
}
.s2 {
  background: var(--l3);
}
.s3 {
  background: var(--l2);
}
.tip :deep(.btn-tag) {
  display: inline-block;
  padding: 0 6px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  white-space: nowrap;
}
</style>
