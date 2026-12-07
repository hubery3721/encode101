<template>
  <div class="layer" :class="`layer-d${Math.min(layer.depth, 4)}`">
    <div class="layer-head">
      <span class="badge">{{ t.layer(layer.depth) }}{{ layer.kind === 'json' ? ' · JSON' : '' }}</span>
    </div>
    <div class="path">
      <EditableText
        v-if="layer.kind === 'json'"
        :field="fieldKey(layer.key, 'json')"
        :text="layer.text"
      />
      <EditableText v-else :field="fieldKey(layer.key, 'path')" :text="layer.path" />
    </div>
    <div v-if="layer.kind === 'url' && (layer.params.length || layer.hash !== null)" class="kv">
      <template v-for="(p, i) in layer.params" :key="i">
        <span class="key" :class="{ danger: p.dup }">{{ p.key }}</span>
        <template v-if="p.child">
          <span class="val muted" :class="{ danger: p.rawQuestion }">
            {{ p.child.kind === 'json' ? t.nestedJson : t.nestedUrl
            }}{{ p.rawQuestion ? t.qUnencoded : '' }}
          </span>
          <div class="full">
            <LayerView :layer="p.child" />
          </div>
        </template>
        <span v-else class="val">
          <EditableText :field="fieldKey(layer.key, `p${i}`)" :text="p.value" />
        </span>
      </template>
      <template v-if="layer.hash !== null">
        <span class="key">#</span>
        <span class="val">
          <EditableText :field="fieldKey(layer.key, 'hash')" :text="layer.hash" />
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import EditableText from './EditableText.vue'
import { fieldKey, type Layer } from '../core/parser'
import { t } from '../i18n'

defineOptions({ name: 'LayerView' })
defineProps<{ layer: Layer }>()
</script>

<style scoped>
.layer {
  --c: var(--l1);
  --cb: var(--l1-bg);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 10px 12px;
  border: 1.5px solid var(--c);
  border-radius: 8px;
  background: var(--cb);
}
.layer-d2 {
  --c: var(--l2);
  --cb: var(--l2-bg);
}
.layer-d3 {
  --c: var(--l3);
  --cb: var(--l3-bg);
}
.layer-d4 {
  --c: var(--l4);
  --cb: var(--l4-bg);
}

.badge {
  align-self: flex-start;
  padding: 1px 7px;
  border-radius: 4px;
  background: var(--c);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}

.path,
.kv {
  font-family: var(--mono);
  font-size: 13px;
  word-break: break-all;
}

.kv {
  display: grid;
  grid-template-columns: minmax(72px, max-content) minmax(0, 1fr);
  gap: 4px 12px;
}
.key {
  color: var(--c);
  font-weight: 600;
  word-break: break-all;
}
.val {
  min-width: 0;
  color: var(--text);
}
.muted {
  color: var(--text-light);
}
.danger {
  color: var(--danger);
}
.full {
  grid-column: 1 / -1;
  min-width: 0;
}
</style>
