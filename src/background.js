import { isLocalHTMLURL, isLocalMarkdownURL, localFileURL } from './file-url-policy.js';

function readerURL(fileURL) {
  const url = new URL(chrome.runtime.getURL('reader.html'));
  if (fileURL) url.searchParams.set('file', fileURL);
  return url.href;
}

const HTML_NOTES_DB = 'md-review-html-notes';
const HTML_NOTES_STORE = 'files';

function openHTMLNotesDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HTML_NOTES_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(HTML_NOTES_STORE)) {
        request.result.createObjectStore(HTML_NOTES_STORE, { keyPath: 'fileURL' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readHTMLNotes(fileURL) {
  const db = await openHTMLNotesDB();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction(HTML_NOTES_STORE).objectStore(HTML_NOTES_STORE).get(fileURL);
      req.onsuccess = () => resolve(Array.isArray(req.result?.notes) ? req.result.notes : []);
      req.onerror = () => reject(req.error);
    });
  } finally { db.close(); }
}

async function mutateHTMLNotes(fileURL, mutator) {
  const db = await openHTMLNotesDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(HTML_NOTES_STORE, 'readwrite');
      const store = tx.objectStore(HTML_NOTES_STORE);
      const getReq = store.get(fileURL);
      let nextNotes = [];
      getReq.onsuccess = () => {
        const current = Array.isArray(getReq.result?.notes) ? getReq.result.notes : [];
        nextNotes = mutator(current);
        store.put({ fileURL, notes: nextNotes });
      };
      getReq.onerror = () => reject(getReq.error);
      tx.oncomplete = () => resolve(nextNotes);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  } finally { db.close(); }
}

function sanitizeHTMLNote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (!text) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : crypto.randomUUID(),
    quote: typeof raw.quote === 'string' ? raw.quote.slice(0, 2000) : '',
    target: typeof raw.target === 'string' ? raw.target.slice(0, 400) : '',
    selector: typeof raw.selector === 'string' ? raw.selector.slice(0, 400) : '',
    location: typeof raw.location === 'string' ? raw.location.slice(0, 200) : '',
    hash: typeof raw.hash === 'string' ? raw.hash.slice(0, 120) : '',
    slideIndex: Number.isInteger(raw.slideIndex) ? raw.slideIndex : null,
    start: Number.isFinite(raw.start) ? raw.start : 0,
    text,
    created: Number.isFinite(raw.created) ? raw.created : Date.now(),
    resolved: Boolean(raw.resolved),
  };
}

chrome.action.onClicked.addListener((tab) => {
  // Preserve the original file tab, so Back cannot loop through automatic preview again.
  if (tab.id != null && isLocalMarkdownURL(tab.url)) chrome.tabs.create({ url: readerURL(tab.url), openerTabId: tab.id });
  else chrome.tabs.create({ url: readerURL() });
});

// Open the setup guide on first installation; routine updates should not interrupt reading.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: readerURL() });
});

// 来源由浏览器提供，不接受消息正文传入的任意 URL 或标签页 ID。
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || sender.tab?.id == null) return;
  if (message?.type === 'open-local-markdown') {
    if (!isLocalMarkdownURL(sender.url)) return;
    respond({ readerURL: readerURL(sender.url) });
    return;
  }
  if (typeof message?.type === 'string' && message.type.startsWith('html-review:')) {
    if (!isLocalHTMLURL(sender.url)) return;
    const fileURL = localFileURL(sender.url);
    if (!fileURL) return;
    (async () => {
      if (message.type === 'html-review:list') {
        return { ok: true, notes: await readHTMLNotes(fileURL) };
      }
      if (message.type === 'html-review:add') {
        const note = sanitizeHTMLNote(message.note);
        if (!note) return { ok: false, error: 'invalid-note' };
        const notes = await mutateHTMLNotes(fileURL, (list) => [...list, note]);
        return { ok: true, notes, note };
      }
      if (message.type === 'html-review:update') {
        const id = typeof message.id === 'string' ? message.id : '';
        const patch = message.patch && typeof message.patch === 'object' ? message.patch : {};
        let found = false;
        const notes = await mutateHTMLNotes(fileURL, (list) => list.map((item) => {
          if (item.id !== id) return item;
          found = true;
          const next = { ...item };
          if (typeof patch.text === 'string' && patch.text.trim()) next.text = patch.text.trim();
          if (typeof patch.resolved === 'boolean') next.resolved = patch.resolved;
          return next;
        }));
        return found ? { ok: true, notes } : { ok: false, error: 'not-found', notes };
      }
      if (message.type === 'html-review:delete') {
        const id = typeof message.id === 'string' ? message.id : '';
        const notes = await mutateHTMLNotes(fileURL, (list) => list.filter((item) => item.id !== id));
        return { ok: true, notes };
      }
      return { ok: false, error: 'unknown-action' };
    })().then(respond).catch(() => respond({ ok: false, error: 'storage-error' }));
    return true;
  }
});
