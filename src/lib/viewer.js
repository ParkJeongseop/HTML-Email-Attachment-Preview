// Renders email HTML in a sandboxed-extension-page iframe.
//
// Why this architecture (short):
//   - Bank/card statement HTML relies on inline JavaScript.
//   - srcdoc / blob: / data: iframes loaded from Gmail inherit Gmail's strict
//     CSP, so inline scripts get blocked and the document renders blank.
//   - chrome-extension:// pages have their OWN CSP — and a page declared in
//     manifest.sandbox.pages can have a permissive sandbox CSP that allows
//     'unsafe-inline'.
//
// The iframe replaces `anchor` in-place. Sizing is computed from:
//   - Width:  `iframe.parentElement.clientWidth` — the content area where the
//             original anchor sat, which preserves Gmail's natural horizontal
//             margin (e.g. Gmail's `.aLF-aPX-K0-Jz` has a 20px border-X that
//             gives the preview its visible left/right padding).
//   - Height: `sizer.clientHeight` (the mail service's stable preview pane)
//             minus the iframe parent's top/bottom padding+border. We can't
//             use `parent.clientHeight` because the parent's height is
//             content-based and would feed back into the iframe height.

(function () {
  const VIEWER_URL = chrome.runtime.getURL('src/ui/viewer.html');
  const VIEWER_WINDOW_URL = chrome.runtime.getURL('src/ui/viewer-window.html');

  function forceReflow(iframe) {
    const orig = iframe.style.minHeight;
    iframe.style.minHeight = '0px';
    void iframe.offsetHeight;
    iframe.style.minHeight = orig || '';
  }

  function verticalChrome(el) {
    // sum of top+bottom padding + border for `el`
    if (!el) return 0;
    const cs = getComputedStyle(el);
    return parseFloat(cs.paddingTop || 0) + parseFloat(cs.paddingBottom || 0)
         + parseFloat(cs.borderTopWidth || 0) + parseFloat(cs.borderBottomWidth || 0);
  }

  /**
   * openPreview({ html, anchor, sizer, ... })
   *   anchor — element to swap for our iframe.
   *   sizer  — element whose height we follow (e.g. Gmail's preview pane).
   */
  function openPreview({ html, anchor, sizer }) {
    if (!anchor || !anchor.parentElement) {
      console.warn('[HEAP] openPreview: missing/detached anchor');
      return null;
    }

    const iframe = document.createElement('iframe');
    iframe.className = 'heap-inline-frame';
    iframe.referrerPolicy = 'no-referrer';
    iframe.src = VIEWER_URL;

    const setSize = () => {
      const parent = iframe.parentElement;
      if (parent && parent.clientWidth > 0) {
        iframe.style.width = parent.clientWidth + 'px';
      }
      if (sizer && sizer.clientHeight > 0) {
        const h = sizer.clientHeight - verticalChrome(parent);
        if (h > 0) iframe.style.height = h + 'px';
      } else {
        iframe.style.height = Math.round(window.innerHeight * 0.88) + 'px';
      }
    };

    const onMessage = (e) => {
      if (e.source !== iframe.contentWindow) return;
      const msg = e.data;
      if (!msg) return;
      if (msg.type === 'heap:ready') {
        iframe.contentWindow.postMessage({ type: 'heap:html', html }, '*');
      } else if (msg.type === 'heap:rendered') {
        forceReflow(iframe);
      }
    };
    window.addEventListener('message', onMessage);

    anchor.replaceWith(iframe);
    setSize();

    // Nudge the mail service to recompute its preview-pane layout, then
    // re-measure on the next frame. Without this the user has to manually
    // resize the window to get a non-collapsed preview after we swap in
    // the iframe (Gmail's projector listeners don't fire on DOM mutation).
    window.dispatchEvent(new Event('resize'));
    requestAnimationFrame(setSize);

    // Ongoing sync — catches any later layout changes (real resize, etc.).
    let ro = null;
    if (sizer && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(setSize);
      ro.observe(sizer);
    }
    const onWinResize = () => setSize();
    window.addEventListener('resize', onWinResize);

    return {
      close() {
        iframe.remove();
        ro?.disconnect();
        window.removeEventListener('message', onMessage);
        window.removeEventListener('resize', onWinResize);
      },
    };
  }

  /**
   * openInNewWindow({ url, filename })
   *   Opens the viewer wrapper page (a non-sandbox extension page) in
   *   a new browser window. The wrapper page then fetches the download
   *   URL through background, embeds the sandbox viewer.html as an
   *   iframe, and posts the HTML once both sides are ready.
   *
   *   The sandbox page itself CANNOT be opened as a top-level window —
   *   Chrome rejects it with "Unsafe attempt to load URL ... Domains,
   *   protocols and ports must match." The wrapper page exists purely
   *   to give the sandbox iframe a home that's allowed at top-level.
   *
   *   The window MUST be opened synchronously inside the click handler
   *   or the popup blocker will reject it.
   */
  function openInNewWindow({ url, filename }) {
    const features = [
      'width=900', 'height=650', 'top=50', 'left=50',
      'resizable=yes', 'scrollbars=yes',
    ].join(',');
    const params = new URLSearchParams();
    if (url) params.set('url', url);
    if (filename) params.set('name', filename);
    const target = VIEWER_WINDOW_URL + '?' + params.toString();
    return window.open(target, '_blank', features);
  }

  window.HEAP = window.HEAP || {};
  window.HEAP.viewer = { openPreview, openInNewWindow };
})();
