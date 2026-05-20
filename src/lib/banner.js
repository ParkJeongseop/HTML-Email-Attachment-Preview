// In-page banner offering "render this HTML" choices when the sender is not
// yet whitelisted. The banner does not block the user — if they ignore it,
// they keep seeing the mail service's native HTML source view.

(function () {
  const i18n = (k, ...a) => chrome.i18n.getMessage(k, a.length ? a : undefined) || k;

  /**
   * inject({ targetEl, senderEmail, onChoice })
   *   targetEl   — element to prepend the banner into
   *   senderEmail — string (may be empty)
   *   onChoice(choice) — called with 'once' | 'always' | 'dismiss'
   */
  function inject({ targetEl, senderEmail, onChoice }) {
    if (!targetEl) return null;
    targetEl.querySelector('.heap-banner')?.remove();

    const banner = document.createElement('div');
    banner.className = 'heap-banner';

    const icon = document.createElement('div');
    icon.className = 'heap-banner__icon';
    icon.textContent = '\u{1F6E1}';
    banner.appendChild(icon);

    const text = document.createElement('div');
    text.className = 'heap-banner__text';
    const title = document.createElement('div');
    title.className = 'heap-banner__title';
    title.textContent = i18n('bannerTitle');
    text.appendChild(title);
    if (senderEmail) {
      const sub = document.createElement('div');
      sub.className = 'heap-banner__sub';
      sub.textContent = i18n('bannerSender', senderEmail);
      text.appendChild(sub);
    }
    banner.appendChild(text);

    const actions = document.createElement('div');
    actions.className = 'heap-banner__actions';

    const once = document.createElement('button');
    once.type = 'button';
    once.className = 'heap-banner__btn heap-banner__btn--secondary';
    once.textContent = i18n('bannerOnce');
    once.addEventListener('click', () => { banner.remove(); onChoice('once'); });
    actions.appendChild(once);

    const always = document.createElement('button');
    always.type = 'button';
    always.className = 'heap-banner__btn heap-banner__btn--primary';
    always.textContent = i18n('bannerAlways');
    always.addEventListener('click', () => { banner.remove(); onChoice('always'); });
    actions.appendChild(always);

    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'heap-banner__btn heap-banner__btn--dismiss';
    dismiss.textContent = '×';
    dismiss.setAttribute('aria-label', i18n('bannerDismiss'));
    dismiss.addEventListener('click', () => { banner.remove(); onChoice('dismiss'); });
    actions.appendChild(dismiss);

    banner.appendChild(actions);

    targetEl.insertBefore(banner, targetEl.firstChild);
    return banner;
  }

  window.HEAP = window.HEAP || {};
  window.HEAP.banner = { inject };
})();
