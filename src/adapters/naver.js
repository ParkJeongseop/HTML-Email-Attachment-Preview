// Naver Mail adapter — NOT YET IMPLEMENTED.
//
// To enable, add a content_scripts entry for `https://mail.naver.com/*` and
// the matching host_permissions / web_accessible_resources matches back into
// `manifest.json`. Then implement attachment-chip detection (selectors will
// need verification against the live DOM) and follow the same flow as
// `src/adapters/gmail.js`:
//
//   1. Find the HTML attachment chip / preview.
//   2. Extract sender + filename + raw HTML.
//   3. Call `window.HEAP.whitelist.has(senderEmail)` — if true, render
//      directly; otherwise inject the banner via `window.HEAP.banner.inject`
//      and render on user choice.
//   4. Render with `window.HEAP.viewer.openPreview({ html, anchor, sizer, ... })`.
