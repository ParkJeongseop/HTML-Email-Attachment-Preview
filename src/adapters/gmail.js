// Gmail adapter.
//
// Strategy: hijack Gmail's existing HTML attachment "preview" screen.
//
// When a user clicks the HTML attachment preview in Gmail, the URL becomes
//   .../#<folder>/<msgid>?projector=1&messagePartId=N.N
// and the HTML source is dumped as text inside <pre class="aLF-aPX-K0-aPE">.
// That source view is mostly useless to non-developers — it's exactly the
// pain HEAP exists to solve.
//
// We detect that state, find the <pre>, and:
//   - whitelisted sender   → render the HTML in our sandboxed viewer iframe
//   - not whitelisted      → insert a non-blocking banner above the source,
//                            offering "Render once" / "Always trust" / dismiss
// If the user picks neither, Gmail's source view stays visible — the safe
// default. This matches normal Gmail UX (the user just sees what Gmail shows)
// while adding the value proposition for trusted senders.

(function () {
  const PRE_SELECTOR    = 'pre.aLF-aPX-K0-aPE';
  const ATTACH_WRAPPER  = '.aLF-aPX-K0';          // one per attachment in popout
  const BANNER_TARGET   = '.aLF-aPX-K0-aOg';     // ancestor of <pre>, full width
  const SENDER_SELECTOR = '.gD';                  // span carrying email="" attr

  // Gmail's preview lazy-loads the attachment content as the user scrolls,
  // appending a fresh `<pre class="aLF-aPX-K0-aPE">` element per page.
  // For small files there's only one pre; for large files (HANA Bank
  // XecureExpress, etc.) the first pre is truncated mid-script and more
  // pres appear after scrolling. Concatenating the textContent of all pres
  // gives the full HTML — no need for the fetch endpoint Gmail uses
  // internally.
  //
  // Scoped to one attachment's wrapper — in popout view with multiple
  // attachments, each attachment has its own `.aLF-aPX-K0` containing its
  // own pre(s); scanning document-wide would splice their HTML together
  // and leave the other attachments blank when we later remove the pres.
  function collectPresText(scope) {
    return Array.from((scope || document).querySelectorAll(PRE_SELECTOR))
      .map((p) => p.textContent || '')
      .join('');
  }

  // In-flight de-duplication. With multi-attachment popout, `scan()` kicks
  // off one `handle()` per attachment back-to-back, and they all hit
  // `loadAllPages()` concurrently. Without dedup, each handle would capture
  // its own `origScrollTop` snapshot — the later ones snapshot AFTER the
  // first has already scrolled to the bottom, so the "restore" leaves the
  // page stuck at the bottom. Sharing one in-flight promise means we capture
  // and restore exactly once per scan burst.
  let loadAllPagesPromise = null;
  async function loadAllPages() {
    if (loadAllPagesPromise) return loadAllPagesPromise;
    loadAllPagesPromise = (async () => {
      const scrollable = document.querySelector('.aLF-aPX-K0-aPH');
      if (!scrollable) return;
      const origScrollTop = scrollable.scrollTop;
      let lastCount = -1;
      for (let i = 0; i < 20; i++) {
        scrollable.scrollTop = scrollable.scrollHeight;
        await new Promise((r) => setTimeout(r, 400));
        const count = document.querySelectorAll(PRE_SELECTOR).length;
        if (count === lastCount) break;
        lastCount = count;
      }
      // Restore scroll position so the user doesn't see us scrolling.
      scrollable.scrollTop = origScrollTop;
    })().finally(() => { loadAllPagesPromise = null; });
    return loadAllPagesPromise;
  }

  async function getFullHtml(scope) {
    // Always scroll-then-collect. Skipping the scroll when the initial text
    // already contains `</body>`/`</html>` was unreliable — many email
    // HTMLs have closing tags mid-content followed by more scripts, which
    // tripped the shortcut and produced truncated renders. The scroll loop
    // is a no-op when there's only one page anyway.
    await loadAllPages();
    return collectPresText(scope);
  }

  function isPreviewPage() {
    // Gmail shows the HTML source view in two places, both with the same
    // `<pre class="aLF-aPX-K0-aPE">` markup:
    //   - in-page projector overlay:  `#…?projector=1&messagePartId=N.N`
    //   - popout new window/tab:      `/mail/u/0/popout?ver=…#attid=…`
    // Rather than enumerating URL shapes, just look for the pre — OR our
    // own iframe, which has replaced the pre after the user rendered.
    // Without the iframe check, scan() would tear `heap-preview-detected`
    // back off the body the moment we replace pre, breaking zoom-hide and
    // print intercept exactly when they should be active.
    return !!(document.querySelector(PRE_SELECTOR)
           || document.querySelector('.heap-inline-frame'));
  }

  function getSenderEmail() {
    const el = document.querySelector(SENDER_SELECTOR);
    const email = el?.getAttribute('email');
    return email ? email.trim().toLowerCase() : null;
  }

  function getFilename() {
    // The Gmail tab title in projector mode starts with the original message
    // subject, but the document.title used by the preview window usually has
    // the attachment filename as its primary heading. Try a few sources.
    const headerName = document.querySelector('.aLF-aPX-bhP, [title$=".html"], [title$=".htm"]');
    const titled = headerName?.getAttribute('title') || headerName?.textContent || '';
    if (/\.html?$/i.test(titled.trim())) return titled.trim();
    return document.title.split(' - ')[0] || 'HTML';
  }

  async function handle(pre) {
    if (pre.dataset.heapHandled === '1') return;
    pre.dataset.heapHandled = '1';

    // Scope all DOM lookups to this attachment's wrapper — popout view can
    // hold multiple attachments side by side, and bleeding across them
    // (concatenating their HTML, or removing siblings' pres) leaves the
    // others blank.
    const wrapper = pre.closest(ATTACH_WRAPPER) || document;
    const html = await getFullHtml(wrapper);
    if (!html || html.length < 50) return;        // not loaded yet
    const senderEmail = getSenderEmail();
    const filename = getFilename();

    // Replace just the <pre> — iframe takes its exact slot inside Gmail's
    // existing preview chrome.
    const anchor = pre;
    const sizer  = wrapper === document ? null : wrapper;
    const render = () => {
      // The scroll-to-load step appended extra <pre> elements for multi-
      // page attachments. Remove them now — only `pre` will be replaced by
      // the iframe, and leaving siblings around shows their raw code below
      // the rendered preview. Scoped to this attachment's wrapper so we
      // don't wipe pres belonging to other attachments in popout view.
      wrapper.querySelectorAll(PRE_SELECTOR).forEach((p) => {
        if (p !== pre) p.remove();
      });
      // Capture references BEFORE replaceWith (pre will be detached after).
      const aOg = pre.closest('.aLF-aPX-K0-aOg');
      const p6  = pre.closest('.aLF-aPX-K0-P6');
      const jz  = pre.closest('.aLF-aPX-K0-Jz');
      const aPH = pre.closest('.aLF-aPX-K0-aPH');

      window.HEAP.viewer.openPreview({
        html, filename, senderEmail, anchor, sizer,
      });

      // Reset the heights Gmail's projector locked in for the long <pre>.
      // Without this, the outer projector scroll (on `.aLF-aPX-K0-aPH`)
      // stays sized for the original code dump and the user sees a stale
      // scrollbar around the now-short iframe — only fixed by manually
      // resizing the window. Releasing the inline heights lets the
      // containers shrink to fit the iframe; only the iframe scrolls.
      for (const el of [aOg, p6, jz]) {
        if (el) el.style.height = 'auto';
      }
      if (aPH) aPH.scrollTop = 0;
    };

    // Document-level print intercept. Attached once and gated on the
    // `heap-preview-detected` body class (added by scan()) so it only fires
    // while we're on a preview page. Catching at the document level
    // (capture phase) on both mousedown and click handles the case where
    // Gmail replaces the print button between renders or triggers print
    // on a non-click event.
    installPrintIntercept();

    // Auto-allow mode (opt-in from popup) bypasses the per-sender banner
    // entirely — every detected HTML attachment renders directly.
    const autoAllow = await window.HEAP.settings.get();
    if (autoAllow || (senderEmail && await window.HEAP.whitelist.has(senderEmail))) {
      render();
      return;
    }

    const target = pre.closest(BANNER_TARGET) || pre.parentElement;
    window.HEAP.banner.inject({
      targetEl: target,
      senderEmail,
      onChoice: async (choice) => {
        if (choice === 'dismiss') return;
        if (choice === 'always' && senderEmail) {
          await window.HEAP.whitelist.add(senderEmail);
        }
        render();
      },
    });
  }

  function extensionAlive() {
    try { return !!(chrome.runtime && chrome.runtime.id); }
    catch { return false; }
  }

  // Gmail's print button doesn't call window.print() — overriding doesn't
  // help. It has no language-independent class either. Match its aria-label
  // across major locales. Add to this list if your locale isn't covered.
  const PRINT_LABELS = new Set([
    '인쇄',       // ko
    'Print',      // en
    '印刷',       // ja
    '打印',       // zh-Hans
    '列印',       // zh-Hant
    'Imprimir',   // es / pt
    'Imprimer',   // fr
    'Drucken',    // de
    'Stampa',     // it
    'Печать',     // ru
    'Друк',       // uk
    'طباعة',      // ar
    'הדפסה',      // he
    'Cetak',      // id / ms
    'Drukuj',     // pl
    'Yazdır',     // tr
    'Skriv ut',   // sv / no
    'Udskriv',    // da
    'Tulosta',    // fi
    'Afdrukken',  // nl
    'Tisk',       // cs
    'Εκτύπωση',   // el
    'พิมพ์',      // th
    'प्रिंट',     // hi
    'In',         // vi
  ]);

  let printInterceptInstalled = false;
  function installPrintIntercept() {
    if (printInterceptInstalled) return;
    printInterceptInstalled = true;
    function findActiveIframe() {
      // Of all rendered HEAP iframes, the one currently on screen is the
      // attachment the user is looking at. Pick the iframe with the largest
      // viewport intersection area — robust against Gmail keeping multiple
      // attachments in the DOM simultaneously (some hidden off-screen).
      const iframes = document.querySelectorAll('.heap-inline-frame');
      if (iframes.length === 0) return null;
      if (iframes.length === 1) return iframes[0];
      let best = iframes[0], bestArea = -1;
      for (const f of iframes) {
        const r = f.getBoundingClientRect();
        const ix = Math.max(0, Math.min(r.right, innerWidth)  - Math.max(r.left, 0));
        const iy = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
        const area = ix * iy;
        if (area > bestArea) { bestArea = area; best = f; }
      }
      return best;
    }

    const handler = (e) => {
      // Active anywhere we've detected a preview page (in-page projector
      // OR popout window), so the print button is hijacked from the moment
      // the user lands on it.
      if (!document.body.classList.contains('heap-preview-detected')) return;
      // Walk up from the click target looking for an aria-labeled element
      // whose label matches any of the known print-button localizations.
      let btn = e.target;
      while (btn && btn !== document.body) {
        const label = btn.getAttribute?.('aria-label');
        if (label && PRINT_LABELS.has(label)) break;
        btn = btn.parentElement;
      }
      if (!btn || btn === document.body) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const iframe = findActiveIframe();
      if (!iframe || !iframe.contentWindow) return;
      iframe.contentWindow.postMessage({ type: 'heap:print' }, '*');
    };
    // Capture phase on both events — Gmail may trigger print on mousedown,
    // and stopping click alone wouldn't catch it.
    document.addEventListener('mousedown', handler, true);
    document.addEventListener('click', handler, true);
  }

  function scan() {
    // Stop everything if the extension was reloaded — the content script is
    // stranded and chrome.* calls will throw "Extension context invalidated".
    if (!extensionAlive()) { obs.disconnect(); return; }
    if (!isPreviewPage()) {
      // Leaving preview UI — clear our body class so unrelated mail views
      // aren't affected by the zoom-hide / print-intercept rules.
      document.body.classList.remove('heap-preview-detected');
      return;
    }
    // Mark the page as a preview-capable state as soon as we detect it.
    // Zoom-button hiding and print intercept hang off this class so they
    // work both in the in-page projector and in the popout new window,
    // regardless of whether the user has clicked render yet.
    document.body.classList.add('heap-preview-detected');
    // Popout view can contain multiple attachments side by side — process
    // each attachment independently. Iterate pres directly (rather than
    // wrappers) so that even if `ATTACH_WRAPPER` ever stops matching
    // — e.g. Gmail tweaks the wrapper class — we still pick up pres and
    // degrade gracefully to single-attachment behavior. Within a wrapper,
    // only the first pre triggers handle(); the rest are multi-page
    // continuations folded in by collectPresText() during handle().
    document.querySelectorAll(PRE_SELECTOR).forEach((pre) => {
      if (pre.dataset.heapHandled === '1') return;
      if (!pre.textContent || pre.textContent.length < 50) return;
      const wrapper = pre.closest(ATTACH_WRAPPER);
      if (wrapper && wrapper.querySelector(PRE_SELECTOR) !== pre) return;
      handle(pre);
    });
  }

  // Initial check + ongoing observation. Gmail loads the <pre> asynchronously
  // after the projector route is navigated to.
  const obs = new MutationObserver(scan);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', scan);
  scan();
})();
