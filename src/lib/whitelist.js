// chrome.storage.sync-backed per-sender whitelist.
//
// Stored as a flat array of email strings under the key `senderWhitelist`.
// Comparison is case-insensitive; storage preserves the casing the user saw.
//
// All operations swallow errors silently. The usual failure mode here is
// "Extension context invalidated", which happens when the extension is
// reloaded while content scripts on existing tabs are still running. There's
// nothing useful the content script can do until the user refreshes — failing
// closed (empty list / no-op writes) is the safest behavior.

(function () {
  const KEY = 'senderWhitelist';

  function alive() {
    try { return !!(chrome.runtime && chrome.runtime.id); }
    catch { return false; }
  }

  async function list() {
    if (!alive()) return [];
    try {
      const { [KEY]: arr = [] } = await chrome.storage.sync.get(KEY);
      return arr;
    } catch {
      return [];
    }
  }

  async function has(email) {
    if (!email) return false;
    const arr = await list();
    const target = email.toLowerCase();
    return arr.some((e) => e.toLowerCase() === target);
  }

  async function add(email) {
    if (!email || !alive()) return;
    try {
      const arr = await list();
      const target = email.toLowerCase();
      if (arr.some((e) => e.toLowerCase() === target)) return;
      arr.push(email);
      await chrome.storage.sync.set({ [KEY]: arr });
    } catch {}
  }

  async function remove(email) {
    if (!email || !alive()) return;
    try {
      const arr = await list();
      const target = email.toLowerCase();
      await chrome.storage.sync.set({
        [KEY]: arr.filter((e) => e.toLowerCase() !== target),
      });
    } catch {}
  }

  window.HEAP = window.HEAP || {};
  window.HEAP.whitelist = { list, has, add, remove };
})();
