// Service worker.
//
// Acts as a fetch proxy for content scripts that need to load an
// attachment from a different host than their mail page. Naver, for
// example, serves its mail UI from `mail.naver.com` but the actual
// attachment payloads live on `download.mail.naver.com` — content-script
// fetch from one to the other is blocked by CORS. From the background
// (with both hosts in `host_permissions`) the request goes through with
// the user's cookies attached.

chrome.runtime.onInstalled.addListener(() => {
  // no-op
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'heap:fetch' || typeof msg.url !== 'string') return;
  (async () => {
    try {
      const res = await fetch(msg.url, { credentials: 'include' });
      const html = await res.text();
      sendResponse({ ok: res.ok, status: res.status, html });
    } catch (err) {
      sendResponse({ ok: false, error: String(err && err.message || err) });
    }
  })();
  return true; // keep the message channel open for the async sendResponse
});
