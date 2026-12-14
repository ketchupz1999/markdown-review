import { reviewPrompt } from './review-prompt.js';

const HOST_ID = 'md-review-html-host';

const STYLES = `
:host {
  all: initial;
  font-family: 'Avenir Next', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', -apple-system, sans-serif;
  color: #292c32;
  --paper: #ffffff;
  --surface: #f7f8fa;
  --text: #292c32;
  --muted: #6c7380;
  --line: #e4e7ee;
  --hover: #eef1f7;
  --accent: #576dc0;
  --accent-hover: #475bb0;
  --accent-wash: #e9edf9;
  --danger: #c33219;
  --shadow: 0 10px 32px rgba(18, 24, 38, 0.22);
}
* { box-sizing: border-box; }
button, textarea { font: inherit; }
button { cursor: pointer; border: 0; background: none; color: inherit; }
button:disabled { opacity: 0.42; cursor: default; }

.shell {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483647;
}
.shell.hidden { display: none; }

.pill {
  position: fixed;
  bottom: 16px;
  right: 16px;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(41, 44, 50, 0.14);
  box-shadow: var(--shadow);
  font-size: 12px;
  line-height: 1;
}
.pill.collapsed {
  padding: 5px 10px;
}
.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  color: var(--text);
  font-weight: 500;
  white-space: nowrap;
  transition: background 0.14s, color 0.14s;
}
.pill-btn:hover:not(:disabled) { background: var(--hover); }
.pill-btn.active { background: var(--accent-wash); color: var(--accent); }
.pill-btn.primary {
  background: var(--accent);
  color: #fff;
}
.pill-btn.primary:hover:not(:disabled) { background: var(--accent-hover); }
.pill-btn.icon-only {
  width: 28px;
  padding: 0;
  justify-content: center;
  color: var(--muted);
}
.pill-sep {
  width: 1px;
  height: 16px;
  background: var(--line);
}

.selection-btn {
  position: fixed;
  pointer-events: auto;
  padding: 6px 12px;
  border-radius: 7px;
  background: var(--accent);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 6px 20px rgba(32, 46, 94, 0.3);
  transform: translateY(-4px);
}
.selection-btn:hover { background: var(--accent-hover); }

.pick-banner {
  position: fixed;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-radius: 999px;
  background: #1f2430;
  color: #fff;
  font-size: 12px;
  box-shadow: var(--shadow);
}
.pick-banner button {
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 11px;
}

.highlight-box {
  position: fixed;
  z-index: 2147483646;
  pointer-events: none;
  border: 2px solid var(--accent);
  background: rgba(87, 109, 192, 0.14);
  border-radius: 4px;
  transition: all 0.06s ease-out;
}
.highlight-label {
  position: absolute;
  left: 0;
  top: -24px;
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--accent);
  color: #fff;
  font-size: 11px;
  line-height: 1.5;
}
.flash-box {
  position: fixed;
  z-index: 2147483646;
  pointer-events: none;
  border: 3px solid var(--accent);
  background: rgba(87, 109, 192, 0.12);
  border-radius: 6px;
  box-shadow: 0 0 0 4px rgba(87, 109, 192, 0.22);
}

.drawer {
  position: fixed;
  top: 54px;
  right: 16px;
  bottom: 66px;
  width: 350px;
  max-width: calc(100vw - 32px);
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.97);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(41, 44, 50, 0.12);
  border-radius: 12px;
  box-shadow: var(--shadow);
  overflow: hidden;
  font-size: 13px;
}
.drawer-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  flex-shrink: 0;
}
.tab-btn {
  padding: 5px 9px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
}
.tab-btn[aria-pressed='true'] {
  background: var(--accent-wash);
  color: var(--accent);
}
.drawer-spacer { flex: 1; }
.filter-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--muted);
  padding: 4px 6px;
  border-radius: 6px;
  cursor: pointer;
  user-select: none;
}
.filter-toggle:hover { background: var(--hover); }
.filter-toggle input { margin: 0; accent-color: var(--accent); }
.close-btn {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  color: var(--muted);
  font-size: 16px;
  line-height: 1;
}
.close-btn:hover { background: var(--hover); color: var(--text); }

.drawer-subbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 12px;
  border-bottom: 1px solid var(--line);
  font-size: 11px;
  color: var(--muted);
  background: #fff;
  flex-shrink: 0;
}
.drawer-subbar span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.drawer-subbar button {
  color: var(--accent);
  font-weight: 500;
  flex-shrink: 0;
}
.drawer-subbar button:hover { text-decoration: underline; }

.drawer-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.empty-state {
  margin: 24px 8px;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.card {
  padding: 11px 12px;
  border-radius: 9px;
  background: var(--surface);
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.card.draft {
  background: #fff;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px rgba(87, 109, 192, 0.12);
}
.card.current-slide {
  border-color: rgba(87, 109, 192, 0.45);
}
.card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--muted);
}
.card-loc {
  text-align: left;
  color: var(--accent);
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 0;
}
.card-loc:hover { text-decoration: underline; }
.card-quote {
  margin: 0;
  padding: 4px 0 4px 9px;
  border-left: 2px solid var(--accent);
  color: #4b5260;
  font-size: 12px;
  line-height: 1.5;
  max-height: 76px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  word-break: break-word;
}
.card-target {
  display: inline-block;
  align-self: flex-start;
  padding: 2px 7px;
  border-radius: 5px;
  background: var(--accent-wash);
  color: var(--accent);
  font-size: 11px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-text {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text);
  white-space: pre-wrap;
  word-break: break-word;
}
.card-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}
.card-actions button {
  color: var(--accent);
  padding: 2px 0;
}
.card-actions button:hover { text-decoration: underline; }
.card-actions button.danger { color: var(--danger); }

.composer-input {
  width: 100%;
  min-height: 82px;
  padding: 8px 9px;
  border-radius: 7px;
  border: 1px solid #cdd3e0;
  background: #fff;
  color: var(--text);
  font-size: 13px;
  line-height: 1.55;
  resize: vertical;
}
.composer-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px rgba(87, 109, 192, 0.16);
}
.composer-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.composer-hint {
  font-size: 11px;
  color: var(--muted);
}
.composer-btns {
  display: flex;
  gap: 6px;
}
.btn-save {
  padding: 6px 12px;
  border-radius: 6px;
  background: var(--accent);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}
.btn-save:hover:not(:disabled) { background: var(--accent-hover); }
.btn-cancel {
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--hover);
  color: var(--text);
  font-size: 12px;
}

.toast {
  position: fixed;
  bottom: 68px;
  right: 16px;
  pointer-events: auto;
  padding: 9px 14px;
  border-radius: 8px;
  background: #1f2430;
  color: #fff;
  font-size: 12px;
  box-shadow: var(--shadow);
}
`;

function decodeFilePath() {
  try {
    return decodeURIComponent(new URL(location.href).pathname);
  } catch {
    return location.pathname;
  }
}

function sendMessage(payload) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage(payload, (response) => {
        if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
        else resolve(response || { ok: false, error: 'no-response' });
      });
    } catch (error) {
      resolve({ ok: false, error: error?.message || 'send-failed' });
    }
  });
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* Fall back for file:// pages where Clipboard API may be restricted. */ }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function getSlides() {
  const candidates = [
    ...document.querySelectorAll('#stage > section.slide-item'),
    ...document.querySelectorAll('section.slide-item'),
  ];
  if (candidates.length) return [...new Set(candidates)];
  const generic = [...document.querySelectorAll('section.slide, .slides > section, [data-slide]')];
  return generic.length >= 2 ? generic : [];
}

function getActiveSlideInfo() {
  const slides = getSlides();
  if (!slides.length) return null;
  let index = slides.findIndex((slide) => slide.classList.contains('is-active'));
  if (index < 0) index = slides.findIndex((slide) => slide.classList.contains('active'));
  if (index < 0) index = slides.findIndex((slide) => slide.classList.contains('live'));
  if (index < 0) index = slides.findIndex((slide) => getComputedStyle(slide).display !== 'none');
  if (index < 0) index = 0;
  const slide = slides[index];
  const slideIndex = index + 1;
  let title = '';
  const notesTitle = document.getElementById('notes-title')?.textContent?.trim() || '';
  const notesMatch = notesTitle.match(/讲者备注\s*[·:：]\s*(.+)/);
  if (notesMatch) title = notesMatch[1].trim();
  if (!title) {
    const heading = slide.querySelector('h1, h2, .kicker, header');
    title = heading?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 60) || '';
  }
  const locationLabel = title ? `第 ${slideIndex} 页 · ${title}` : `第 ${slideIndex} 页`;
  return { slide, slides, slideIndex, total: slides.length, title, location: locationLabel, hash: `#${slideIndex}` };
}

function detectContext(anchorNode = null) {
  const slideInfo = getActiveSlideInfo();
  if (slideInfo) {
    let start = 0;
    if (anchorNode && slideInfo.slide.contains(anchorNode)) {
      try {
        const before = document.createRange();
        before.selectNodeContents(slideInfo.slide);
        before.setEnd(anchorNode, 0);
        start = before.toString().length;
      } catch { start = 0; }
    }
    return {
      location: slideInfo.location,
      hash: slideInfo.hash,
      slideIndex: slideInfo.slideIndex,
      start,
    };
  }
  const headings = [...document.querySelectorAll('h1, h2, h3')];
  let matched = null;
  if (anchorNode) {
    matched = headings.filter((h) =>
      h.contains(anchorNode) || (h.compareDocumentPosition(anchorNode) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).at(-1);
  } else {
    matched = headings.find((h) => h.getBoundingClientRect().top >= -40) || headings[0] || null;
  }
  const headingText = matched?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 80) || '';
  return {
    location: headingText || document.title || '页面',
    hash: matched?.id ? `#${matched.id}` : '',
    slideIndex: null,
    start: 0,
  };
}

function buildSelector(element) {
  if (!element || element === document.documentElement || element === document.body) return '';
  if (element.id) return `#${CSS.escape(element.id)}`;
  const parts = [];
  let current = element;
  for (let depth = 0; current && current !== document.body && depth < 5; depth++) {
    let part = current.localName;
    if (current.id) {
      parts.unshift(`#${CSS.escape(current.id)}`);
      break;
    }
    const classes = [...current.classList]
      .filter((name) => name && !/^(is-active|active|live|hover)$/.test(name))
      .slice(0, 2)
      .map((name) => `.${CSS.escape(name)}`)
      .join('');
    if (classes) part += classes;
    const parent = current.parentElement;
    if (parent) {
      const siblings = [...parent.children].filter((child) => child.localName === current.localName);
      if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(current) + 1})`;
    }
    parts.unshift(part);
    current = parent;
  }
  return parts.join(' > ');
}

function describeElement(element) {
  if (!element) return '页面区域';
  const tag = element.localName;
  if (tag === 'img') {
    const alt = element.getAttribute('alt')?.trim();
    return alt ? `图片「${alt.slice(0, 40)}」` : '图片';
  }
  if (tag === 'svg' || element.closest('svg')) return '图表 / SVG 图形';
  const snippet = element.textContent?.replace(/\s+/g, ' ').trim() || '';
  const tagLabel = /^h[1-6]$/.test(tag) ? '标题' : tag === 'footer' ? '页脚' : tag === 'header' ? '页眉' : '区域';
  if (snippet) return `${tagLabel}「${snippet.slice(0, 42)}${snippet.length > 42 ? '…' : ''}」`;
  const cls = [...element.classList].filter((c) => !/^(is-active|active)$/.test(c)).slice(0, 2).join('.');
  return cls ? `${tagLabel} (.${cls})` : tagLabel;
}

function jumpToSlide(targetSlideIndex) {
  const info = getActiveSlideInfo();
  if (!info || info.slideIndex === targetSlideIndex) return;
  const diff = targetSlideIndex - info.slideIndex;
  const key = diff > 0 ? 'ArrowRight' : 'ArrowLeft';
  const steps = Math.min(Math.abs(diff), info.total + 2);
  for (let i = 0; i < steps; i++) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  }
  const after = getActiveSlideInfo();
  if (after && after.slideIndex !== targetSlideIndex) {
    location.hash = `#${targetSlideIndex}`;
  }
}

export function mountHTMLReview() {
  if (document.getElementById(HOST_ID)) return;
  const host = document.createElement('div');
  host.id = HOST_ID;
  host.dataset.mdReviewHost = 'true';
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = STYLES;
  shadow.appendChild(style);

  const shell = document.createElement('div');
  shell.className = 'shell';
  shadow.appendChild(shell);

  const highlightEl = document.createElement('div');
  highlightEl.className = 'highlight-box';
  highlightEl.style.display = 'none';
  const highlightLabelEl = document.createElement('span');
  highlightLabelEl.className = 'highlight-label';
  highlightEl.appendChild(highlightLabelEl);
  shadow.appendChild(highlightEl);

  const flashEl = document.createElement('div');
  flashEl.className = 'flash-box';
  flashEl.style.display = 'none';
  shadow.appendChild(flashEl);

  // Prevent keystrokes inside the overlay from triggering slide deck shortcuts.
  for (const eventName of ['keydown', 'keyup', 'keypress']) {
    shell.addEventListener(eventName, (event) => {
      event.stopPropagation();
    });
  }

  const state = {
    notes: [],
    drawerOpen: false,
    pillCollapsed: false,
    showResolved: false,
    onlyCurrentSlide: false,
    pickMode: false,
    selectionDraft: null,
    draft: null,
    draftText: '',
    toast: '',
    currentSlideInfo: getActiveSlideInfo(),
  };

  let toastTimer = null;
  let flashTimer = null;
  let focusDraftNext = false;

  function setHoverBox(rect, label) {
    if (!rect || !state.pickMode || document.fullscreenElement) {
      highlightEl.style.display = 'none';
      return;
    }
    highlightEl.style.display = 'block';
    highlightEl.style.left = `${rect.left}px`;
    highlightEl.style.top = `${rect.top}px`;
    highlightEl.style.width = `${rect.width}px`;
    highlightEl.style.height = `${rect.height}px`;
    highlightLabelEl.textContent = label || '';
  }

  function showToast(message) {
    state.toast = message;
    clearTimeout(toastTimer);
    render();
    toastTimer = setTimeout(() => {
      state.toast = '';
      render();
    }, 3200);
  }

  function flashElement(selector) {
    if (!selector) return;
    try {
      const target = document.querySelector(selector);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      flashEl.style.display = 'block';
      flashEl.style.left = `${rect.left}px`;
      flashEl.style.top = `${rect.top}px`;
      flashEl.style.width = `${rect.width}px`;
      flashEl.style.height = `${rect.height}px`;
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => {
        flashEl.style.display = 'none';
      }, 1500);
    } catch { /* Ignore invalid selectors if HTML structure changed. */ }
  }

  async function loadNotes() {
    const res = await sendMessage({ type: 'html-review:list' });
    if (res.ok && Array.isArray(res.notes)) {
      state.notes = res.notes;
      if (!state.draft) render();
    }
  }

  function openNewDraft(draft) {
    state.pickMode = false;
    setHoverBox(null);
    state.selectionDraft = null;
    state.draft = draft;
    state.draftText = draft.text || '';
    state.showResolved = false;
    state.drawerOpen = true;
    state.pillCollapsed = false;
    focusDraftNext = true;
    render();
  }

  function closeDraft() {
    state.draft = null;
    state.draftText = '';
    render();
  }

  async function saveDraft() {
    if (!state.draft) return;
    const text = state.draftText.trim();
    if (!text) return;
    if (state.draft.id) {
      const res = await sendMessage({ type: 'html-review:update', id: state.draft.id, patch: { text } });
      if (res.ok) {
        state.notes = res.notes;
        closeDraft();
        showToast('批注已更新');
      } else {
        showToast('保存失败，请重试');
      }
      return;
    }
    const res = await sendMessage({
      type: 'html-review:add',
      note: {
        quote: state.draft.quote || '',
        target: state.draft.target || '',
        selector: state.draft.selector || '',
        location: state.draft.location || '',
        hash: state.draft.hash || '',
        slideIndex: state.draft.slideIndex ?? null,
        start: state.draft.start || 0,
        text,
      },
    });
    if (res.ok) {
      state.notes = res.notes;
      closeDraft();
      showToast('批注已保存');
    } else {
      showToast('保存失败，请重试');
    }
  }

  async function toggleResolve(note) {
    const res = await sendMessage({
      type: 'html-review:update',
      id: note.id,
      patch: { resolved: !note.resolved },
    });
    if (res.ok) {
      state.notes = res.notes;
      render();
    }
  }

  async function deleteNote(note) {
    const res = await sendMessage({ type: 'html-review:delete', id: note.id });
    if (res.ok) {
      state.notes = res.notes;
      if (state.draft?.id === note.id) closeDraft();
      else render();
    }
  }

  async function copyAllNotes() {
    const openNotes = state.notes.filter((n) => !n.resolved);
    if (!openNotes.length) return;
    const prompt = reviewPrompt(decodeFilePath(), openNotes);
    const ok = await copyToClipboard(prompt);
    showToast(ok ? `已复制 ${openNotes.length} 条待处理批注` : '复制失败，请先点击页面后再试');
  }

  function jumpToNote(note) {
    if (note.slideIndex != null) {
      jumpToSlide(note.slideIndex);
      state.currentSlideInfo = getActiveSlideInfo();
      render();
    } else if (note.hash) {
      const id = note.hash.replace(/^#/, '');
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (note.selector) {
      requestAnimationFrame(() => flashElement(note.selector));
    }
  }

  function createEl(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'className') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    for (const child of children.flat()) {
      if (child === undefined || child === null || child === false) continue;
      el.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return el;
  }

  function render() {
    const isFS = Boolean(document.fullscreenElement);
    shell.classList.toggle('hidden', isFS);
    if (isFS) {
      highlightEl.style.display = 'none';
      flashEl.style.display = 'none';
    }
    shell.replaceChildren();

    const openNotes = state.notes.filter((n) => !n.resolved);
    const resolvedNotes = state.notes.filter((n) => n.resolved);
    const slideInfo = state.currentSlideInfo;
    const currentSlideIdx = slideInfo?.slideIndex ?? null;

    if (state.pickMode) {
      shell.appendChild(
        createEl('div', { className: 'pick-banner' },
          createEl('span', {}, '点击页面任意区域或图片写批注 · 按 Esc 取消'),
          createEl('button', {
            type: 'button',
            onClick: () => { state.pickMode = false; setHoverBox(null); render(); },
          }, '取消')
        )
      );
    }

    if (state.selectionDraft && !state.draft && !state.pickMode) {
      shell.appendChild(
        createEl('button', {
          type: 'button',
          className: 'selection-btn',
          style: { left: `${state.selectionDraft.left}px`, top: `${state.selectionDraft.top}px` },
          onPointerdown: (e) => e.preventDefault(),
          onClick: () => openNewDraft(state.selectionDraft),
        }, '写批注')
      );
    }

    if (state.pillCollapsed) {
      shell.appendChild(
        createEl('div', { className: 'pill collapsed' },
          createEl('button', {
            type: 'button',
            className: 'pill-btn',
            title: '展开批注工具栏',
            onClick: () => { state.pillCollapsed = false; render(); },
          }, `批注 ${openNotes.length}`)
        )
      );
    } else {
      shell.appendChild(
        createEl('div', { className: 'pill', role: 'toolbar', 'aria-label': 'HTML 批注工具栏' },
          createEl('button', {
            type: 'button',
            className: 'pill-btn',
            title: slideInfo ? `给当前页（${slideInfo.location}）写批注` : '给当前页面写批注',
            onClick: () => {
              state.currentSlideInfo = getActiveSlideInfo();
              const ctx = detectContext();
              openNewDraft({ quote: '', target: '', selector: '', ...ctx });
            },
          }, slideInfo ? '+ 评当前页' : '+ 评本页'),
          createEl('button', {
            type: 'button',
            className: `pill-btn ${state.pickMode ? 'active' : ''}`,
            title: '点击页面中的任意图片、图表或板块写批注',
            onClick: () => {
              state.pickMode = !state.pickMode;
              setHoverBox(null);
              state.selectionDraft = null;
              render();
            },
          }, state.pickMode ? '取消点选' : '点选区域'),
          createEl('span', { className: 'pill-sep' }),
          createEl('button', {
            type: 'button',
            className: `pill-btn ${state.drawerOpen ? 'active' : ''}`,
            'aria-expanded': String(state.drawerOpen),
            onClick: () => {
              state.currentSlideInfo = getActiveSlideInfo();
              state.drawerOpen = !state.drawerOpen;
              render();
            },
          }, `批注 ${openNotes.length}`),
          createEl('button', {
            type: 'button',
            className: 'pill-btn primary',
            disabled: !openNotes.length,
            onClick: copyAllNotes,
          }, `复制给 Agent (${openNotes.length})`),
          createEl('button', {
            type: 'button',
            className: 'pill-btn icon-only',
            title: '收起批注栏',
            'aria-label': '收起批注栏',
            onClick: () => { state.pillCollapsed = true; state.drawerOpen = false; state.pickMode = false; setHoverBox(null); render(); },
          }, '—')
        )
      );
    }

    if (state.drawerOpen) {
      let visible = (state.showResolved ? resolvedNotes : openNotes).slice();
      if (state.onlyCurrentSlide && currentSlideIdx != null) {
        visible = visible.filter((n) => n.slideIndex === currentSlideIdx);
      }
      visible.sort((a, b) =>
        (a.slideIndex ?? Number.MAX_SAFE_INTEGER) - (b.slideIndex ?? Number.MAX_SAFE_INTEGER) ||
        (a.start ?? 0) - (b.start ?? 0) ||
        (a.created ?? 0) - (b.created ?? 0)
      );

      const bodyChildren = [];

      const renderComposer = (draftObj) => {
        const textarea = createEl('textarea', {
          className: 'composer-input',
          placeholder: '写下你的修改意见…（⌘/Ctrl + Enter 保存）',
          'aria-label': '批注意见',
          onInput: (e) => {
            state.draftText = e.currentTarget.value;
            saveBtn.disabled = !state.draftText.trim();
          },
          onKeydown: (e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void saveDraft();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              closeDraft();
            }
          },
        });
        textarea.value = state.draftText;

        const saveBtn = createEl('button', {
          type: 'button',
          className: 'btn-save',
          disabled: !state.draftText.trim(),
          onClick: () => void saveDraft(),
        }, '保存批注');

        const card = createEl('section', { className: 'card draft', 'data-review-card': 'draft' },
          createEl('div', { className: 'card-meta' },
            createEl('span', { className: 'card-loc' }, draftObj.location || '页面'),
            createEl('span', {}, draftObj.id ? '编辑中' : '新批注')
          ),
          draftObj.quote ? createEl('blockquote', { className: 'card-quote' }, draftObj.quote) : null,
          !draftObj.quote && draftObj.target ? createEl('span', { className: 'card-target' }, draftObj.target) : null,
          textarea,
          createEl('div', { className: 'composer-actions' },
            createEl('span', { className: 'composer-hint' }, '⌘/Ctrl + Enter 保存'),
            createEl('div', { className: 'composer-btns' },
              createEl('button', { type: 'button', className: 'btn-cancel', onClick: closeDraft }, '取消'),
              saveBtn
            )
          )
        );

        if (focusDraftNext) {
          focusDraftNext = false;
          requestAnimationFrame(() => textarea.focus());
        }
        return card;
      };

      if (state.draft && !state.draft.id) {
        bodyChildren.push(renderComposer(state.draft));
      }

      if (!visible.length && !(state.draft && !state.draft.id)) {
        bodyChildren.push(
          createEl('p', { className: 'empty-state' },
            state.showResolved
              ? '还没有已解决的批注。'
              : state.onlyCurrentSlide && currentSlideIdx != null
                ? '这一页还没有批注。可以划字、点「+ 评当前页」或「点选区域」。'
                : '选中页面文字后点「写批注」，或直接点上方「+ 评当前页」「点选区域」。'
          )
        );
      }

      for (const note of visible) {
        if (state.draft?.id === note.id) {
          bodyChildren.push(renderComposer(state.draft));
          continue;
        }
        const dateStr = note.created ? new Date(note.created).toLocaleDateString('zh-CN') : '';
        const isCurrent = currentSlideIdx != null && note.slideIndex === currentSlideIdx;
        bodyChildren.push(
          createEl('section', {
            className: `card ${isCurrent ? 'current-slide' : ''}`,
            'data-review-card': note.id,
          },
            createEl('div', { className: 'card-meta' },
              createEl('button', {
                type: 'button',
                className: 'card-loc',
                title: '点击跳转到对应位置',
                onClick: () => jumpToNote(note),
              }, note.location || '页面'),
              createEl('span', {}, dateStr)
            ),
            note.quote ? createEl('blockquote', { className: 'card-quote' }, note.quote) : null,
            !note.quote && note.target ? createEl('span', { className: 'card-target' }, note.target) : null,
            createEl('p', { className: 'card-text' }, note.text),
            createEl('div', { className: 'card-actions' },
              createEl('button', {
                type: 'button',
                disabled: Boolean(state.draft),
                onClick: () => openNewDraft({ ...note }),
              }, '编辑'),
              createEl('button', {
                type: 'button',
                className: 'danger',
                onClick: () => void deleteNote(note),
              }, '删除'),
              createEl('button', {
                type: 'button',
                onClick: () => void toggleResolve(note),
              }, note.resolved ? '重新打开' : '解决')
            )
          )
        );
      }

      shell.appendChild(
        createEl('aside', { className: 'drawer', 'aria-label': 'HTML 批注列表' },
          createEl('header', { className: 'drawer-header' },
            createEl('button', {
              type: 'button',
              className: 'tab-btn',
              'aria-pressed': String(!state.showResolved),
              onClick: () => { if (!state.draft) { state.showResolved = false; render(); } },
            }, `待处理 ${openNotes.length}`),
            createEl('button', {
              type: 'button',
              className: 'tab-btn',
              'aria-pressed': String(state.showResolved),
              disabled: Boolean(state.draft),
              onClick: () => { state.showResolved = true; render(); },
            }, `已解决 ${resolvedNotes.length}`),
            createEl('span', { className: 'drawer-spacer' }),
            slideInfo ? createEl('label', { className: 'filter-toggle' },
              createEl('input', {
                type: 'checkbox',
                checked: state.onlyCurrentSlide,
                onChange: (e) => { state.onlyCurrentSlide = e.currentTarget.checked; render(); },
              }),
              '仅本页'
            ) : null,
            createEl('button', {
              type: 'button',
              className: 'close-btn',
              'aria-label': '关闭批注抽屉',
              onClick: () => { state.drawerOpen = false; render(); },
            }, '×')
          ),
          slideInfo ? createEl('div', { className: 'drawer-subbar' },
            createEl('span', { title: slideInfo.location }, `当前：${slideInfo.location}`),
            createEl('button', {
              type: 'button',
              onClick: () => {
                const ctx = detectContext();
                openNewDraft({ quote: '', target: '', selector: '', ...ctx });
              },
            }, '+ 评这一页')
          ) : null,
          createEl('div', { className: 'drawer-body' }, bodyChildren)
        )
      );
    }

    if (state.toast) {
      shell.appendChild(createEl('div', { className: 'toast', role: 'status' }, state.toast));
    }
  }

  function updateSelectionButton() {
    if (state.draft || state.pickMode) {
      if (state.selectionDraft) { state.selectionDraft = null; render(); }
      return;
    }
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) {
      if (state.selectionDraft) { state.selectionDraft = null; render(); }
      return;
    }
    const range = sel.getRangeAt(0);
    if (host.contains(range.commonAncestorContainer)) return;
    const quote = range.toString().replace(/\s+/g, ' ').trim();
    if (!quote) {
      if (state.selectionDraft) { state.selectionDraft = null; render(); }
      return;
    }
    const rect = range.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const ctx = detectContext(range.startContainer);
    state.selectionDraft = {
      quote: quote.slice(0, 1200),
      target: '',
      selector: buildSelector(range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement),
      ...ctx,
      left: Math.max(8, Math.min(window.innerWidth - 96, rect.left)),
      top: Math.max(8, rect.top - 36),
    };
    render();
  }

  document.addEventListener('selectionchange', updateSelectionButton);
  document.addEventListener('mouseup', () => setTimeout(updateSelectionButton, 0));

  document.addEventListener('mousemove', (event) => {
    if (!state.pickMode) return;
    const target = event.target;
    if (!target || target === host || host.contains(target) || target === document.documentElement || target === document.body) {
      setHoverBox(null);
      return;
    }
    const rect = target.getBoundingClientRect();
    setHoverBox(rect, describeElement(target));
  }, true);

  document.addEventListener('click', (event) => {
    if (!state.pickMode) return;
    if (event.target === host || host.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.target;
    const ctx = detectContext(target);
    openNewDraft({
      quote: '',
      target: describeElement(target),
      selector: buildSelector(target),
      ...ctx,
    });
  }, true);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.pickMode) {
      event.preventDefault();
      event.stopPropagation();
      state.pickMode = false;
      setHoverBox(null);
      render();
    }
  }, true);

  document.addEventListener('fullscreenchange', render);
  window.addEventListener('focus', () => void loadNotes());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void loadNotes();
  });

  function syncSlideInfo() {
    const next = getActiveSlideInfo();
    if (next?.slideIndex !== state.currentSlideInfo?.slideIndex || next?.title !== state.currentSlideInfo?.title) {
      state.currentSlideInfo = next;
      if (!state.draft && (state.drawerOpen || !state.pillCollapsed)) render();
    }
  }

  // Watch slide changes driven by JS frameworks or custom slide scripts.
  const observer = new MutationObserver(() => syncSlideInfo());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true });
  window.addEventListener('hashchange', syncSlideInfo);

  render();
  void loadNotes();
}
