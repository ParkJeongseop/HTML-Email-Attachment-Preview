# HTML Email Attachment Preview

Preview HTML email attachments inline — no download required. With a per-sender whitelist for safety.

Most webmail services preview PDFs and images inline, but force HTML attachments through a download-and-open-from-disk roundtrip. This is especially painful in Korea, where financial statements (명세서) and receipts are routinely sent as HTML because they rely on JavaScript. This extension brings PDF-style inline preview to HTML attachments.

## Security model

HTML attachments can execute scripts, so this extension uses two layers:

1. **Per-sender whitelist (UX layer)** — The first time you preview an HTML attachment from a sender, you confirm. Choose "Always trust" and that sender is remembered.
2. **Sandboxed extension page (security layer)** — Every preview renders inside an iframe pointing at a page declared in `manifest.sandbox.pages`. That page runs at an opaque origin without `allow-same-origin`, so even malicious HTML cannot read the parent mail page, send authenticated requests, or reach extension APIs. A permissive sandbox CSP lets the email's own inline scripts execute (needed to render Korean statement HTMLs that decrypt their body in JS), but the opaque origin still walls them off from the host page.

The sandboxed extension page is the actual security boundary. The whitelist exists for user comfort.

The extension popup also offers an explicit opt-in **auto-allow** toggle: when on, every detected HTML attachment renders directly, skipping the per-sender banner. The sandbox boundary still applies, but the per-sender confirmation step is removed.

## Supported mail services

- Gmail ✅

Naver and Daum support is planned. The current adapter files for those services are placeholders only and are not registered in the manifest yet.

## Tested mail patterns (Gmail)

- StatiCrypt (Toss receipts and similar)
- XecureExpress (하나은행 보안암호첨부 and other bank PDFs delivered as HTML)
- vestmail (KB, 현대카드)
- UniSafeMail (하나카드)

## Development

```bash
# Load unpacked: chrome://extensions → Developer mode → Load unpacked → this folder
# Build per-browser zips (WSL):
bash publish.sh
```

## TODO before first release

- [ ] Add extension icons (16/48/128) and reference them in `manifest.json`
- [ ] Naver/Daum adapters — verify chip selectors and download URL extraction against the live DOM, then re-enable in `manifest.json`

## License

MIT
