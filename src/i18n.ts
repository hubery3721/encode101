import { computed, ref } from 'vue'
import type { Issue } from './core/parser'

export type Lang = 'en' | 'zh'

const messages = {
  en: {
    encTitle: 'Encode / Decode',
    encHint: 'Select part of the text to transform only that part',
    encPlaceholder: 'Text to encode or decode',
    encode: 'Encode',
    decode: 'Decode',
    sendToParser: 'Visualize →',
    parseTitle: 'Visualize',
    parseHint: 'Expanded automatically; click ✎ next to a value to edit it',
    transformed: (type: 'encode' | 'decode', sel: boolean) =>
      `${type === 'encode' ? 'Encoded' : 'Decoded'} ${sel ? 'the selection' : 'everything'}`,
    stepUndone: 'Undid the last step',
    sent: 'Sent to the visualizer',
    tipTitle: 'Building a nested URL',
    tipSteps: [
      'Start from the <b>innermost</b> value: select it and click <span class="btn-tag">Encode</span>',
      'Then select the value <b>one layer out</b> and click <span class="btn-tag">Encode</span> again, working outward',
      'When done, click <span class="btn-tag">Visualize →</span> to check the layers',
    ],
    tipFoot:
      'Wrong selection? <span class="btn-tag">↶ Undo</span> goes back one step and restores the selection too.',
    tagline: 'See what your URL <em>hides</em>.',
    sub: 'Build nested URLs by encoding layer by layer, or paste one to see every nested layer and query parameter. Edit any value and it is re-encoded from the inside out.',
    placeholder: 'Paste a URL…',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed, please copy it manually',
    undo: '↶ Undo',
    sample: 'Sample',
    clear: 'Clear',
    empty: 'Paste a URL above and it will be expanded layer by layer.',
    ok: (n: number) => `✓ ${n} layer${n > 1 ? 's' : ''}, no duplicate keys or unencoded ?`,
    editWarn: 'The URL has the issues above; double-check the result after editing.',
    layer: (n: number) => `Layer ${n}`,
    nestedUrl: 'nested URL ↓',
    nestedJson: 'JSON ↓',
    qUnencoded: ' (? not encoded)',
    emptyValue: '(empty)',
    editTitle: 'Edit this value',
    confirm: 'OK',
    cancel: 'Cancel',
    editHint: 'Enter to save, Esc to cancel',
    badJson: 'Invalid JSON: check quotes, commas and brackets',
    edited: 'Updated, the URL above has been re-encoded',
    undone: 'Undid the last edit',
    privacy: '100% client-side. Nothing you paste leaves your browser.',
    issue: (i: Issue) =>
      i.type === 'duplicate-key'
        ? `Layer ${i.depth} has a duplicate key: ${i.key}`
        : `Layer ${i.depth}: value of ${i.key} contains an unencoded ?, check that the following params belong to the layer you expect`,
  },
  zh: {
    encTitle: 'URL 编码 / 解码',
    encHint: '选中一段只处理选中部分',
    encPlaceholder: '输入要编码或解码的内容',
    encode: '编码',
    decode: '解码',
    sendToParser: '贴到解析区 →',
    parseTitle: '链接可视化解析',
    parseHint: '粘贴后自动拆开，点值旁边的 ✎ 可直接修改',
    transformed: (type: 'encode' | 'decode', sel: boolean) =>
      `已${type === 'encode' ? '编码' : '解码'}${sel ? '选中的部分' : '全部内容'}`,
    stepUndone: '已撤回上一步',
    sent: '已贴到解析区',
    tipTitle: '拼多层链接小技巧',
    tipSteps: [
      '从<b>最里层</b>开始：选中某个参数的值，点 <span class="btn-tag">编码</span>',
      '再选中<b>上一层</b>的值，再点 <span class="btn-tag">编码</span>，一层层往外',
      '拼好后点 <span class="btn-tag">贴到解析区 →</span>，看分层对不对',
    ],
    tipFoot: '选错了？点 <span class="btn-tag">↶ 撤回</span> 回到上一步，选中的范围也会恢复',
    tagline: '让复杂链接，<em>一目了然</em>。',
    sub: '一层层编码拼出多层链接，或粘贴一个链接按层展开所有嵌套地址和参数。点值旁边的 ✎ 直接修改，会自动逐层重新编码。',
    placeholder: '粘贴一个链接…',
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败，请手动复制',
    undo: '↶ 撤回',
    sample: '填入示例',
    clear: '清空',
    empty: '在上面粘贴一个链接，下面会按层展开。',
    ok: (n: number) => `✓ 共 ${n} 层，没发现重复 key 或没编码的 ?`,
    editWarn: '链接本身有上面的问题，修改后请再核对一下结果',
    layer: (n: number) => `第 ${n} 层`,
    nestedUrl: '嵌套地址 ↓',
    nestedJson: 'JSON ↓',
    qUnencoded: '（? 没编码）',
    emptyValue: '（空）',
    editTitle: '修改这个值',
    confirm: '确定',
    cancel: '取消',
    editHint: '回车确定，Esc 取消',
    badJson: 'JSON 格式不对，请检查引号、逗号和括号',
    edited: '已修改，上方链接已更新',
    undone: '已撤回上一次修改',
    privacy: '纯前端处理，粘贴的内容不会离开你的浏览器。',
    issue: (i: Issue) =>
      i.type === 'duplicate-key'
        ? `第 ${i.depth} 层有重复的 key：${i.key}`
        : `第 ${i.depth} 层 ${i.key} 的值里有没编码的 ?，请确认后面的参数都在你想要的层`,
  },
}

const STORAGE_KEY = 'encode101-lang'

const detect = (): Lang => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'zh') return saved
  } catch {
    /* storage unavailable */
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export const lang = ref<Lang>(detect())

export const setLang = (l: Lang) => {
  lang.value = l
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'
  try {
    localStorage.setItem(STORAGE_KEY, l)
  } catch {
    /* storage unavailable */
  }
}

export const t = computed(() => messages[lang.value])
