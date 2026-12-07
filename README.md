# encode101

**See what your URL hides.** · 让复杂链接，一目了然。

A visualizer for nested URLs and encoding layers.

Paste a URL whose parameters contain other (encoded) URLs — App deep links, mini-program
WebView paths, OAuth `redirect_uri`, ad tracking links — and encode101 expands it layer by
layer. Edit any value in the tree and the whole URL is re-encoded from the inside out;
untouched parameters keep their original encoding.

- Recursive parsing of nested URLs and JSON values
- Color-coded layers
- Inline editing with automatic re-encoding and undo
- Warnings for duplicate keys and unencoded `?`
- English / 中文
- 100% client-side: nothing you paste leaves your browser

## Development

```bash
npm install
npm run dev      # dev server
npm test         # parser unit tests
npm run build    # type-check + build to dist/
```

The parsing engine lives in [`src/core/parser.ts`](src/core/parser.ts) and has no UI dependencies.

## License

MIT
