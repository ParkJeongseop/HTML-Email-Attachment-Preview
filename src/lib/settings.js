// chrome.storage.sync-backed extension settings.
//
// Currently a single boolean: `autoAllowAll`. When true, the per-sender
// banner flow is bypassed and every detected HTML attachment is rendered
// directly. Default is false (per-sender confirmation), which is the
// safer behavior — auto-allow must be explicit opt-in from the popup.
//
// Errors are swallowed silently, same as `whitelist.js`. The common
// failure mode is "Extension context invalidated" after a reload; falling
// back to the safe default (auto-allow OFF) is the right choice.

(function () {
  const KEY = 'autoAllowAll';

  function alive() {
    try { return !!(chrome.runtime && chrome.runtime.id); }
    catch { return false; }
  }

  async function get() {
    if (!alive()) return false;
    try {
      const { [KEY]: v = false } = await chrome.storage.sync.get(KEY);
      return !!v;
    } catch {
      return false;
    }
  }

  async function set(value) {
    if (!alive()) return;
    try {
      await chrome.storage.sync.set({ [KEY]: !!value });
    } catch {}
  }

  window.HEAP = window.HEAP || {};
  window.HEAP.settings = { get, set };
})();
