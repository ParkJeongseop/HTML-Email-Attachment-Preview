// Naver Mail adapter.
//
// Naver shows attachments as `<li class="file_item">` chips inside
// `<ul class="file_list">`. PDF chips include a `<button class="button_preview">`
// that opens Naver's docviewer in a new window (900x650, top=50, left=50).
// HTML chips don't get that button by default — this adapter inserts an
// identical button into HTML chips so the user gets the same "click to
// preview in a new window" UX they're used to from PDFs.
//
// The download URL on a chip points at `download.mail.naver.com`, which is
// a different host from `mail.naver.com` — content-script fetch is blocked
// by CORS. We proxy through the background service worker (which has both
// hosts in host_permissions) via a `heap:fetch` message.

(function () {
  const CHIP_SELECTOR     = 'li.file_item';
  const HTML_MARKER       = 'em.svg_file_html';      // file-type icon for HTML
  const DOWNLOAD_LINK     = 'a.file_link';           // chip-level anchor
  const FILENAME_TEXT     = '.file_title .text';
  const FILENAME_EXT      = '.file_title .file_extension';
  const SENDER_BTN        = 'button.button_user';
  const TASK_AREA         = '.task';                 // chip's right-side button row
  const HEAP_BTN_CLASS    = 'button_preview heap-preview-btn';

  function getSenderEmail() {
    const el = document.querySelector(SENDER_BTN);
    return el ? window.HEAP.sender.parse(el.textContent || '') : null;
  }

  function getFilename(chip) {
    const name = chip.querySelector(FILENAME_TEXT)?.textContent?.trim() || '';
    const ext  = chip.querySelector(FILENAME_EXT)?.textContent?.trim() || '';
    return (name + ext) || 'attachment.html';
  }

  function getDownloadUrl(chip) {
    const a = chip.querySelector(DOWNLOAD_LINK);
    return a ? a.href : null;
  }

  function isHtmlChip(chip) {
    // Prefer the icon class (most reliable). Fall back to the extension span.
    if (chip.querySelector(HTML_MARKER)) return true;
    const ext = chip.querySelector(FILENAME_EXT)?.textContent?.trim().toLowerCase();
    return ext === '.html' || ext === '.htm';
  }

  async function onPreviewClick(chip, ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const url = getDownloadUrl(chip);
    if (!url) return;
    const filename = getFilename(chip);
    const senderEmail = getSenderEmail();

    const start = () => {
      // Must be a synchronous call inside the user gesture so the
      // popup blocker doesn't reject the new window. The wrapper page
      // takes care of the cross-host fetch and the iframe handshake.
      window.HEAP.viewer.openInNewWindow({ url, filename });
    };

    const autoAllow = await window.HEAP.settings.get();
    if (autoAllow || (senderEmail && await window.HEAP.whitelist.has(senderEmail))) {
      start();
      return;
    }

    // Not whitelisted — show a banner above the attachment list. The
    // file_attachments wrapper is the most stable anchor; otherwise fall
    // back to the chip's grandparent so the banner sits visually with
    // the attachments rather than at the top of the page.
    const target = chip.closest('.file_attachments') || chip.parentElement;
    window.HEAP.banner.inject({
      targetEl: target,
      senderEmail,
      onChoice: async (choice) => {
        if (choice === 'dismiss') return;
        if (choice === 'always' && senderEmail) {
          await window.HEAP.whitelist.add(senderEmail);
        }
        start();
      },
    });
  }

  function injectButton(chip) {
    if (chip.dataset.heap === '1') return;
    if (!isHtmlChip(chip)) return;
    chip.dataset.heap = '1';

    const task = chip.querySelector(TASK_AREA);
    if (!task) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = HEAP_BTN_CLASS;
    btn.textContent = chrome.i18n.getMessage('previewAttachmentBtn') || '첨부파일 미리보기';
    btn.addEventListener('click', (e) => onPreviewClick(chip, e));
    // Place it before the download/MYBOX/delete cluster so it reads
    // left-to-right like the PDF preview button does.
    task.insertBefore(btn, task.firstChild);
  }

  function extensionAlive() {
    try { return !!(chrome.runtime && chrome.runtime.id); }
    catch { return false; }
  }

  function scan(root) {
    if (!extensionAlive()) { obs.disconnect(); return; }
    (root || document).querySelectorAll(CHIP_SELECTOR).forEach(injectButton);
  }

  const obs = new MutationObserver(() => scan());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
