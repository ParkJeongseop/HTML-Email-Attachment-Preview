// Wrapper-window controller.
//
// MV3 forbids inline scripts on regular extension pages — that's why this
// lives in its own .js file even though it's tightly coupled to
// viewer-window.html.
//
// Role:
//   1. Read the download URL + filename from query params.
//   2. Ask background to fetch the HTML (cross-host CORS proxy).
//   3. Wait for the embedded sandbox viewer.html to signal heap:ready.
//   4. Post the HTML to the iframe; reveal it; hide the spinner.
// On any failure, swap in the error panel.

(function () {
  const params = new URLSearchParams(location.search);
  const url = params.get('url');
  const name = params.get('name') || '';
  if (name) document.title = name;

  const iframe = document.getElementById('viewer');
  const loadingEl = document.getElementById('loading');
  const errorView = document.getElementById('errorView');
  const printBtn = document.getElementById('printBtn');

  document.getElementById('loadingLabel').textContent =
    chrome.i18n.getMessage('viewerWindowLoading') || 'Loading…';
  printBtn.setAttribute('aria-label',
    chrome.i18n.getMessage('viewerWindowPrint') || 'Print');

  // Print routes through the sandbox viewer's existing heap:print
  // handler — both viewer.html's own message listener and the patched
  // listener inside the email's document context respond to it, so
  // window.print() fires from whichever scope owns the current rendered
  // body.
  printBtn.addEventListener('click', () => {
    try { iframe.contentWindow.postMessage({ type: 'heap:print' }, '*'); }
    catch (e) { /* iframe may have been navigated away */ }
  });

  let viewerReady = false;
  let html = null;
  let failed = false;

  function tryDeliver() {
    if (failed || !viewerReady || html === null) return;
    iframe.contentWindow.postMessage({ type: 'heap:html', html }, '*');
    loadingEl.style.display = 'none';
    iframe.style.display = 'block';
    printBtn.classList.add('visible');
  }

  function showError(title, body) {
    failed = true;
    document.getElementById('errorTitle').textContent = title;
    document.getElementById('errorBody').textContent = body || '';
    loadingEl.style.display = 'none';
    iframe.style.display = 'none';
    errorView.style.display = 'flex';
  }

  window.addEventListener('message', (e) => {
    if (e.source !== iframe.contentWindow) return;
    if (e.data && e.data.type === 'heap:ready') {
      viewerReady = true;
      tryDeliver();
    }
  });

  if (!url) {
    showError(
      chrome.i18n.getMessage('viewerWindowErrorTitle') || 'Cannot preview',
      chrome.i18n.getMessage('viewerWindowMissingUrl') || 'No attachment URL was provided.'
    );
    return;
  }

  chrome.runtime.sendMessage({ type: 'heap:fetch', url }, (response) => {
    if (chrome.runtime.lastError) {
      showError(
        chrome.i18n.getMessage('viewerWindowErrorTitle') || 'Cannot preview',
        chrome.runtime.lastError.message
      );
      return;
    }
    if (!response || !response.ok) {
      showError(
        chrome.i18n.getMessage('viewerWindowErrorTitle') || 'Cannot preview',
        (response && response.error) || 'Download failed.'
      );
      return;
    }
    html = response.html;
    tryDeliver();
  });
})();
