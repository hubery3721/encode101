<template>
  <div v-if="editing" class="editor">
    <textarea
      ref="inputRef"
      v-model="draft"
      rows="1"
      spellcheck="false"
      @input="autosize"
      @keydown.enter.exact.prevent="save"
      @keydown.esc.prevent="cancel"
    ></textarea>
    <div class="editor-btns">
      <button type="button" class="btn primary small" @click="save">{{ t.confirm }}</button>
      <button type="button" class="btn small" @click="cancel">{{ t.cancel }}</button>
      <span class="editor-hint">{{ t.editHint }}</span>
    </div>
  </div>
  <span v-else class="editable" :class="{ hl: ctx?.highlight.value === field }">
    <span v-if="text" class="text">{{ text }}</span>
    <span v-else class="text empty">{{ t.emptyValue }}</span>
    <button v-if="ctx" type="button" class="edit-btn" :title="t.editTitle" @click="start">
      <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
        <path
          fill="currentColor"
          d="M11.7 1.3a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4L5.4 13.6 1.5 14.5l.9-3.9 9.3-9.3Zm-.7 2.1L3.6 10.8l-.4 1.9 1.9-.4L12.5 5 11 3.4Z"
        />
      </svg>
    </button>
  </span>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { EDIT_CTX } from '../core/editCtx'
import { t } from '../i18n'

const props = defineProps<{ field: string; text: string }>()

const ctx = inject(EDIT_CTX, null)
const draft = ref('')
const inputRef = ref<HTMLTextAreaElement>()
const editing = computed(() => ctx?.editing.value === props.field)

const autosize = () => {
  const el = inputRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 180)}px`
}

watch(editing, (on) => {
  if (!on) return
  nextTick(() => {
    const el = inputRef.value
    if (!el) return
    autosize()
    el.focus()
    el.select()
  })
})

const start = () => {
  if (!ctx) return
  draft.value = props.text
  ctx.editing.value = props.field
}

const save = () => {
  ctx?.commit(props.field, draft.value)
}

const cancel = () => {
  if (ctx) ctx.editing.value = null
}
</script>

<style scoped>
.editable {
  border-radius: 3px;
  transition: background-color 0.3s;
}
.editable.hl {
  background: var(--hl);
  box-shadow: 0 0 0 2px var(--hl);
}
.empty {
  color: var(--text-light);
}

.edit-btn {
  display: inline-flex;
  align-items: center;
  margin-left: 6px;
  padding: 2px 4px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--text-light);
  vertical-align: -1px;
  cursor: pointer;
}
.edit-btn:hover {
  background: var(--hover);
  color: var(--c, var(--accent));
}

.editor {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.editor textarea {
  width: 100%;
  padding: 4px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--text);
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.5;
  resize: none;
  outline: none;
}
.editor textarea:focus {
  border-color: var(--accent);
}
.editor-btns {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.editor-hint {
  color: var(--text-light);
  font-family: var(--sans);
  font-size: 12px;
}
</style>
