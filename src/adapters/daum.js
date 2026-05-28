// Daum Mail adapter — also covers Kakao Mail.
//
// Daum and Kakao share the same mail UI: `<li>` chips inside
// `<ul class="list_file">`, identical class names, identical chip layout.
// The only host-level difference is the download host:
//   - Daum:  cmail.daum.net
//   - Kakao: cmail.kakao.com
// Both are registered in manifest host_permissions so the background
// fetch proxy can pull HTML from either.
//
// PDF chips include an `<a class="btn_preview">미리보기</a>` inside the
// `.info_file` span, which opens the host's PDF preview. HTML chips don't
// get that button by default — this adapter inserts an identical anchor
// into HTML chips so users get the same one-click preview UX.
//
// Content-script fetch on cmail.{daum,kakao} works (CORS headers permit
// it), but we still route through the background `heap:fetch` proxy for
// symmetry with the Naver adapter and so the path keeps working if the
// hosts tighten their CORS later.

(function () {
  const CHIP_SELECTOR     = 'ul.list_file > li';
  const HTML_MARKER       = 'span.ico_html';
  const DOWNLOAD_LINK     = 'a.wrap_fileinfo';
  const FILENAME_TEXT     = '.txt_filename';
  const SENDER_LINK       = 'a.link_mailaddr';
  const INFO_FILE         = '.box_fileinfo .info_file';
  const FILESIZE_TEXT     = '.txt_filesize';
  const HEAP_BTN_CLASS    = 'btn_preview heap-preview-btn';

  function getSenderEmail() {
    const el = document.querySelector(SENDER_LINK);
    return el ? window.HEAP.sender.parse(el.textContent || '') : null;
  }

  function getFilename(chip) {
    return chip.querySelector(FILENAME_TEXT)?.textContent?.trim() || 'attachment.html';
  }

  function getDownloadUrl(chip) {
    const a = chip.querySelector(DOWNLOAD_LINK);
    return a ? a.href : null;
  }

  function isHtmlChip(chip) {
    if (chip.querySelector(HTML_MARKER)) return true;
    const name = (chip.querySelector(FILENAME_TEXT)?.textContent || '').trim().toLowerCase();
    return /\.html?$/.test(name);
  }

  async function onPreviewClick(chip, ev) {
    ev.preventDefault();
    ev.stopPropagation();

    const url = getDownloadUrl(chip);
    if (!url) return;
    const filename = getFilename(chip);
    const senderEmail = getSenderEmail();

    const start = () => {
      // Sync call inside the click handler so the popup blocker doesn't
      // reject the new window. Same flow as Naver — the wrapper page
      // handles the fetch + sandbox iframe handshake.
      window.HEAP.viewer.openInNewWindow({ url, filename });
    };

    const autoAllow = await window.HEAP.settings.get();
    if (autoAllow || (senderEmail && await window.HEAP.whitelist.has(senderEmail))) {
      start();
      return;
    }

    // Not whitelisted — show a banner above the attachment list.
    const target = chip.closest('ul.list_file')?.parentElement || chip.parentElement;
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

    // Match Daum's PDF preview pattern: the 미리보기 anchor lives inside
    // `.info_file`, immediately after the filesize (separated by a
    // `txt_bar` divider). Reusing Daum's own `btn_preview` class means
    // the host page's CSS styles our button identically.
    const infoFile = chip.querySelector(INFO_FILE);
    if (!infoFile) return;
    const filesize = infoFile.querySelector(FILESIZE_TEXT);

    const divider = document.createElement('span');
    divider.className = 'txt_bar';

    const btn = document.createElement('a');
    btn.href = '#';
    btn.className = HEAP_BTN_CLASS;
    btn.textContent = chrome.i18n.getMessage('previewBtn') || '미리보기';
    btn.addEventListener('click', (e) => onPreviewClick(chip, e));

    if (filesize && filesize.nextSibling) {
      infoFile.insertBefore(divider, filesize.nextSibling);
      infoFile.insertBefore(btn, divider.nextSibling);
    } else {
      infoFile.appendChild(divider);
      infoFile.appendChild(btn);
    }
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
