// Popup: list and remove trusted senders.

const i18n = (k) => chrome.i18n.getMessage(k) || k;
const KEY = 'senderWhitelist';

async function render() {
  document.getElementById('title').textContent = i18n('popupTitle');
  document.getElementById('empty').textContent = i18n('popupEmpty');

  const { [KEY]: list = [] } = await chrome.storage.sync.get(KEY);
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

    const span = document.createElement('span');
    span.className = 'email';
    span.textContent = email;

    const btn = document.createElement('button');
    btn.className = 'remove';
    btn.type = 'button';
    btn.textContent = i18n('popupRemove');
    btn.addEventListener('click', async () => {
      const target = email.toLowerCase();
      const { [KEY]: cur = [] } = await chrome.storage.sync.get(KEY);
      await chrome.storage.sync.set({
        [KEY]: cur.filter((e) => e.toLowerCase() !== target),
      });
      render();
    });

    li.appendChild(span);
    li.appendChild(btn);
    ul.appendChild(li);
  }
}

render();
