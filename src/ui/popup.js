// Popup: auto-allow toggle + trusted sender management.

const i18n = (k) => chrome.i18n.getMessage(k) || k;
const WHITELIST_KEY = 'senderWhitelist';
const AUTO_ALLOW_KEY = 'autoAllowAll';

async function readState() {
  const { [WHITELIST_KEY]: list = [], [AUTO_ALLOW_KEY]: autoAllow = false } =
    await chrome.storage.sync.get([WHITELIST_KEY, AUTO_ALLOW_KEY]);
  return { list, autoAllow: !!autoAllow };
}

function applyAutoAllowUI(autoAllow) {
  const section = document.getElementById('sendersSection');
  const inactiveNote = document.getElementById('sendersInactive');
  if (autoAllow) {
    section.classList.add('inactive');
    inactiveNote.classList.remove('hidden');
  } else {
    section.classList.remove('inactive');
    inactiveNote.classList.add('hidden');
  }
}

function renderStatic() {
  document.getElementById('title').textContent = i18n('popupTitle');
  document.getElementById('autoAllowLabel').textContent =
    i18n('settingsAutoAllowLabel');
  document.getElementById('autoAllowWarning').textContent =
    i18n('settingsAutoAllowWarning');
  document.getElementById('sendersTitle').textContent =
    i18n('popupSendersHeading');
  document.getElementById('sendersInactive').textContent =
    i18n('popupSendersInactive');
  document.getElementById('empty').textContent = i18n('popupEmpty');
}

function renderSenderList(list) {
  const ul = document.getElementById('list');
  const empty = document.getElementById('empty');
  ul.innerHTML = '';

  if (list.length === 0) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  for (const email of list) {
    const li = document.createElement('li');

    // Only the sender's domain (never the full address) goes to Google.
    const favicon = document.createElement('img');
    favicon.className = 'favicon';
    favicon.alt = '';
    favicon.referrerPolicy = 'no-referrer';
    favicon.addEventListener('error', () => {
      favicon.style.visibility = 'hidden';
    });
    favicon.src =
      'https://www.google.com/s2/favicons?domain=' +
      encodeURIComponent(email.split('@').pop()) +
      '&sz=32';
    li.appendChild(favicon);

    const span = document.createElement('span');
    span.className = 'email';
    span.textContent = email;

    const btn = document.createElement('button');
    btn.className = 'remove';
    btn.type = 'button';
    btn.textContent = i18n('popupRemove');
    btn.addEventListener('click', async () => {
      const target = email.toLowerCase();
      const { [WHITELIST_KEY]: cur = [] } =
        await chrome.storage.sync.get(WHITELIST_KEY);
      await chrome.storage.sync.set({
        [WHITELIST_KEY]: cur.filter((e) => e.toLowerCase() !== target),
      });
      const { list } = await readState();
      renderSenderList(list);
    });

    li.appendChild(span);
    li.appendChild(btn);
    ul.appendChild(li);
  }
}

async function init() {
  renderStatic();

  const { list, autoAllow } = await readState();
  const toggle = document.getElementById('autoAllow');
  toggle.checked = autoAllow;
  applyAutoAllowUI(autoAllow);
  renderSenderList(list);

  toggle.addEventListener('change', async () => {
    await chrome.storage.sync.set({ [AUTO_ALLOW_KEY]: toggle.checked });
    applyAutoAllowUI(toggle.checked);
  });
}

init();
