// Layer-by-layer URL parsing: each layer is split on ? / & / =, and every
// param value is decoded once. If the decoded value still contains a `?`, it
// is parsed as the next layer; a value that looks like JSON becomes a JSON layer.
// `rebuild` goes the other way: change one value, then re-encode outward layer
// by layer. Params that were not touched keep their original raw text.

export interface UrlLayer {
  kind: 'url'
  depth: number
  /** Position in the tree: root is `r`, the child of param i is `${key}.${i}` */
  key: string
  path: string
  /** Whether the source had a `?` (if not, none is added back) */
  hasQuery: boolean
  params: LayerParam[]
  /** Fragment after the query (without `#`), null when absent */
  hash: string | null
}

export interface JsonLayer {
  kind: 'json'
  depth: number
  key: string
  text: string
}

export type Layer = UrlLayer | JsonLayer

export interface LayerParam {
  key: string
  value: string
  /** Raw value from the source, written back verbatim when unchanged */
  raw: string
  hasEq: boolean
  child: Layer | null
  /** The same key appears earlier in this layer */
  dup: boolean
  /** The raw value contains an unencoded `?` */
  rawQuestion: boolean
}

export type Issue =
  | { type: 'duplicate-key'; depth: number; key: string }
  | { type: 'unencoded-question'; depth: number; key: string }

export interface ParseResult {
  root: UrlLayer
  maxDepth: number
  issues: Issue[]
}

const MAX_DEPTH = 7

export const safeDecode = (s: string): string => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** Unique id of an editable field: path / hash / json / p{param index} */
export const fieldKey = (layerKey: string, field: string) => `${layerKey}|${field}`

export const parseUrl = (input: string): ParseResult => {
  const issues: Issue[] = []
  let maxDepth = 0

  const parseValue = (raw: string, depth: number, key: string): Layer | null => {
    if (depth >= MAX_DEPTH) return null
    const decoded = safeDecode(raw)
    if (decoded.includes('?')) return parseLayer(decoded, depth + 1, key)
    const trimmed = decoded.trim()
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const text = JSON.stringify(JSON.parse(trimmed))
        maxDepth = Math.max(maxDepth, depth + 1)
        return { kind: 'json', depth: depth + 1, key, text }
      } catch {
        return null
      }
    }
    return null
  }

  const parseLayer = (str: string, depth: number, layerKey: string): UrlLayer => {
    maxDepth = Math.max(maxDepth, depth)
    const qIndex = str.indexOf('?')
    const path = qIndex > -1 ? str.slice(0, qIndex) : str
    let query = qIndex > -1 ? str.slice(qIndex + 1) : ''
    // Only a `#` after the `?` counts; in hash routes (/#/page?a=1) the `#` is part of the path
    let hash: string | null = null
    const hIndex = query.indexOf('#')
    if (hIndex > -1) {
      hash = query.slice(hIndex + 1)
      query = query.slice(0, hIndex)
    }
    const seen = new Set<string>()
    const params: LayerParam[] = []

    query
      .split('&')
      .filter(Boolean)
      .forEach((pair) => {
        const eq = pair.indexOf('=')
        const key = eq > -1 ? pair.slice(0, eq) : pair
        const raw = eq > -1 ? pair.slice(eq + 1) : ''
        const dup = seen.has(key)
        seen.add(key)
        const rawQuestion = raw.includes('?')
        if (dup) issues.push({ type: 'duplicate-key', depth, key })
        if (rawQuestion) issues.push({ type: 'unencoded-question', depth, key })
        const child = parseValue(raw, depth, `${layerKey}.${params.length}`)
        params.push({
          key,
          value: child ? '' : safeDecode(raw),
          raw,
          hasEq: eq > -1,
          child,
          dup,
          rawQuestion,
        })
      })

    return { kind: 'url', depth, key: layerKey, path, hasQuery: qIndex > -1, params, hash }
  }

  const root = parseLayer(input.trim(), 1, 'r')
  return { root, maxDepth, issues }
}

const LIGHT_SAFE: Record<string, string> = { '%2F': '/', '%3A': ':', '%40': '@', '%2C': ',' }

/** If the original value was not encoded (e.g. /pages/a/b), keep / : @ , as-is to avoid noisy diffs */
const encodeValue = (raw: string, value: string) => {
  const enc = encodeURIComponent(value)
  if (raw.includes('%')) return enc
  return enc.replace(/%2F|%3A|%40|%2C/gi, (m) => LIGHT_SAFE[m.toUpperCase()] ?? m)
}

/** Set field `target` to `value` and return the new full URL */
export const rebuild = (root: UrlLayer, target: string, value: string): string => {
  const build = (layer: Layer): { str: string; changed: boolean } => {
    if (layer.kind === 'json') {
      const hit = fieldKey(layer.key, 'json') === target
      return { str: hit ? value : layer.text, changed: hit }
    }

    let changed = false
    let path = layer.path
    if (fieldKey(layer.key, 'path') === target) {
      path = value
      changed = true
    }

    const pairs = layer.params.map((p, i) => {
      let next: string | null = null
      if (p.child) {
        const r = build(p.child)
        if (r.changed) next = encodeURIComponent(r.str)
      } else if (fieldKey(layer.key, `p${i}`) === target) {
        next = encodeValue(p.raw, value)
      }
      if (next === null) return p.hasEq ? `${p.key}=${p.raw}` : p.key
      changed = true
      return `${p.key}=${next}`
    })

    let hash = layer.hash
    if (fieldKey(layer.key, 'hash') === target) {
      hash = value || null
      changed = true
    }

    const query = layer.hasQuery || pairs.length ? `?${pairs.join('&')}` : ''
    return { str: path + query + (hash !== null ? `#${hash}` : ''), changed }
  }

  return build(root).str
}
