import { describe, expect, it } from 'vitest'
import { fieldKey, parseUrl, rebuild, type UrlLayer } from './parser'

const SAMPLE =
  'myapp://webview?url=https%3A%2F%2Fexample.com%2Factivity%3Fredirect%3D%252Fvip%253Ffrom%253Dshare%26source%3Dbanner'

describe('parseUrl', () => {
  it('splits nested layers', () => {
    const { root, maxDepth, issues } = parseUrl(SAMPLE)
    expect(maxDepth).toBe(3)
    expect(issues).toEqual([])
    expect(root.path).toBe('myapp://webview')
    const l2 = root.params[0].child as UrlLayer
    expect(l2.path).toBe('https://example.com/activity')
    expect(l2.params[1]).toMatchObject({ key: 'source', value: 'banner' })
    const l3 = l2.params[0].child as UrlLayer
    expect(l3.path).toBe('/vip')
    expect(l3.params[0]).toMatchObject({ key: 'from', value: 'share' })
  })

  it('parses JSON values as a layer', () => {
    const { root } = parseUrl('/p?data=%7B%22a%22%3A1%7D')
    expect(root.params[0].child).toMatchObject({ kind: 'json', depth: 2, text: '{"a":1}' })
  })

  it('reports duplicate keys and unencoded ?', () => {
    const { issues } = parseUrl('/p?a=1&a=2&u=/x?y=1')
    expect(issues).toEqual([
      { type: 'duplicate-key', depth: 1, key: 'a' },
      { type: 'unencoded-question', depth: 1, key: 'u' },
    ])
  })

  it('keeps hash after query, not inside hash routes', () => {
    expect(parseUrl('/p?a=1#top').root.hash).toBe('top')
    expect(parseUrl('https://a.com/#/page?a=1').root.path).toBe('https://a.com/#/page')
  })
})

describe('rebuild', () => {
  it('re-encodes an inner value outward and keeps untouched params', () => {
    const { root } = parseUrl(SAMPLE)
    const next = rebuild(root, fieldKey('r.0.0', 'p0'), 'push')
    expect(next).toBe(SAMPLE.replace('share', 'push'))
  })

  it('is a no-op when nothing changes', () => {
    const { root } = parseUrl(SAMPLE)
    expect(rebuild(root, 'none', 'x')).toBe(SAMPLE)
  })
})
