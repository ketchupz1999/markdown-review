import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

import { createPortal } from 'preact/compat';
import { isPending, reviewPrompt } from './review-prompt.js';
import { noteNamespace, pathAlias } from './review-file.js';
function readNotes(namespace) {
  const result = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(namespace)) continue;
    try {
      const note = JSON.parse(localStorage.getItem(key));
      if (note && typeof note.text === 'string' && typeof note.quote === 'string') result.push(note);
    } catch { /* Keep other notes readable if one stored note is damaged. */ }
  }
  return result.sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
}

function anchoredStart(note, content) {
  let start = note.start;
  if (content.slice(start, start + note.quote.length) !== note.quote) {
    start = content.indexOf(note.quote);
    if (start < 0 || content.indexOf(note.quote, start + 1) >= 0) return null;
  }
  return start;
}

function anchoredRange(root, note, start) {
  if (start === null) return null;
  const finish = start + note.quote.length;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let offset = 0;
  let begun = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const end = offset + node.length;
    if (!begun && start >= offset && start < end) {
      range.setStart(node, start - offset);
      begun = true;
    }
    if (begun && finish <= end) {
      range.setEnd(node, finish - offset);
      return range;
    }
    offset = end;
  }
  return null;
}

export async function copyText(text, notify, success) {
  try { await navigator.clipboard.writeText(text); notify(success); }
  catch { notify('剪贴板写入失败，请让此标签页获得焦点后再试。'); }
}

const category = note => note.idea ? 'idea' : note.resolved ? 'resolved' : 'pending';

function Preview({ text, quote = false, onExpand }) {
  const ref = useRef();
  const [clipped, setClipped] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);
  const Tag = quote ? 'blockquote' : 'p';
  return <>
    <Tag ref={ref}>{text}</Tag>
    {clipped && <button class="review-more" onClick={onExpand}>
      {quote ? '展开引用' : '展开全文 · ' + Array.from(text).length + ' 字'}
    </button>}
  </>;
}

function ReviewDialog({ title, onClose, children }) {
  const ref = useRef();
  useLayoutEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} class="review-confirm review-details" aria-label={title} onClose={onClose}>
    <h2>{title}</h2>
    {children}
  </dialog>;
}

function CopySelection({ notes, onClose, onCopy }) {
  const [checked, setChecked] = useState([]);
  const selected = notes.filter(n => checked.includes(n.id)).map(n => n.id);
  return <ReviewDialog title="选择批注" onClose={onClose}>
    <div class="review-scroll">
      {notes.map(note => <label key={note.id} class="review-choice">
        <input type="checkbox" checked={checked.includes(note.id)} onChange={e =>
          setChecked(e.currentTarget.checked ? [...checked, note.id] : checked.filter(id => id !== note.id))}/>
        <span><small>{note.quote}</small>{note.text}</span>
      </label>)}
      {!notes.length && '暂无待处理批注。'}
    </div>
    <form method="dialog">
      <strong>已选 {selected.length} 条</strong>
      <button value="cancel">取消</button>
      <button class="review-primary" disabled={!selected.length} onClick={()=>onCopy(selected)}>复制</button>
    </form>
  </ReviewDialog>;
}

function ReviewConfirmation({ action, filename, onClose }) {
  const dialog = useRef();
  useLayoutEffect(() => { dialog.current.showModal(); }, []);
  const { deletion, targets } = action;
  const opinion = deletion && targets[0].text;
  return <dialog ref={dialog} class="review-confirm" aria-labelledby="review-confirm-title"
    aria-describedby="review-confirm-details" onClose={e=>onClose(e.currentTarget.returnValue === 'confirm')}>
    <h2 id="review-confirm-title">{deletion ? (targets[0].idea ? '删除这条随想？' : '删除这条批注？') : '全部标记为已解决？'}</h2>
    <div id="review-confirm-details">
      {deletion ? <>
        <p class="review-excerpt">「{opinion.length > 100 ? opinion.slice(0, 100) + '…' : opinion}」</p>
        <p>删除后无法恢复。</p>
      </> : <p>将《{filename}》的 {targets.length} 条待处理批注全部标记为已解决。批注不会删除，可随时逐条重新打开。</p>}
    </div>
    <form method="dialog">
      <button autofocus value="cancel">取消</button>
      <button class={deletion ? 'review-danger' : 'review-primary'} value="confirm">{deletion ? '确认删除' : '全部解决'}</button>
    </form>
  </dialog>;
}

export function Review({ article, margin, identity, path, absolutePath, parsed, notify }) {
  const namespace = noteNamespace(identity);
  const [notes, setNotes] = useState([]);
  const [selection, setSelection] = useState(null);
  const [draft, setDraft] = useState(null);
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [tab, setTab] = useState(null);
  const [asIdea, setAsIdea] = useState(false);
  const [detail, setDetail] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [target, setTarget] = useState(null);
  const [hovered, setHovered] = useState([]);
  const [confirmation, setConfirmation] = useState(null);
  // Keep stored notes intact for edits and bulk confirmation.
  const [starts, setStarts] = useState(new Map());
  const position = note => starts.get(note.id) ?? note.start;
  const documentOrder = (a, b) => position(a) - position(b) || (a.created || 0) - (b.created || 0);
  const openNotes = notes.filter(isPending).sort(documentOrder);
  const ideas = notes.filter(n => n.idea);
  const resolvedCount = notes.length - openNotes.length - ideas.length;
  const active = tab ?? (!openNotes.length && ideas.length ? 'idea' : 'pending');
  const open = expanded ?? (openNotes.length + ideas.length > 0);
  const rail = useRef();
  const input = useRef();
  useLayoutEffect(() => {
    const refresh = (event) => {
      if (event.key === null || event.key === pathAlias(identity) || event.key.startsWith(noteNamespace(identity))) setNotes(readNotes(noteNamespace(identity)));
    };
    setNotes(readNotes(noteNamespace(identity)));
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [namespace, identity]);

  useLayoutEffect(() => {
    const root = article.current;
    if (!root || !CSS.highlights) return;
    let anchors;
    function paint() {
      const content = root.textContent;
      const offsets = new Map(notes.map(n => [n.id, anchoredStart(n, content)]));
      setStarts(offsets);
      const comments = new Highlight(), thoughts = new Highlight();
      anchors = new Map();
      for (const note of notes) {
        if ((category(note) === 'resolved') !== (open && active === 'resolved')) continue;
        const range = anchoredRange(root, note, offsets.get(note.id));
        if (!range) continue;
        anchors.set(range, note);
        (note.idea ? thoughts : comments).add(range);
      }
      CSS.highlights.set('md-review', comments);
      CSS.highlights.set('md-idea', thoughts);
    }
    function hits(e) {
      if (draft || e.buttons || e.target.closest('a,button,input') || !window.getSelection().isCollapsed) return [];
      const matches = [];
      for (const [range, note] of anchors) {
        if ([...range.getClientRects()].some(r => e.clientX >= r.left && e.clientX < r.right &&
          e.clientY >= r.top && e.clientY < r.bottom)) matches.push(note);
      }
      return matches;
    }
    function hover(e) {
      const ids = hits(e).map(n => n.id);
      setHovered(prev => prev.length === ids.length && prev.every((id,i)=>id === ids[i]) ? prev : ids);
    }
    function leave() { setHovered([]); }
    function locate(e) {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const matches = hits(e);
      if (!matches.length) return;
      // Repeated clicks cycle through overlapping passages, including identical selections.
      const index = matches.findIndex(n => n.id === target?.id);
      const next = matches[(index + 1) % matches.length];
      setExpanded(true);
      setTab(category(next));
      setTarget({id:next.id});
      leave();
    }
    paint();
    const observer = new MutationObserver(paint);
    observer.observe(root, { childList: true, subtree: true });
    root.addEventListener('pointermove', hover);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('click', locate);
    return () => {
      observer.disconnect();
      CSS.highlights.delete('md-review');
      CSS.highlights.delete('md-idea');
      root.removeEventListener('pointermove', hover);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('click', locate);
    };
  }, [article, notes, parsed, open, active, draft, target]);

  useLayoutEffect(() => {
    function capture() {
      const sel = window.getSelection();
      const root = article.current;
      if (!root || !namespace || draft || !sel.rangeCount || sel.isCollapsed) return setSelection(null);
      const range = sel.getRangeAt(0);
      if (!root.contains(range.commonAncestorContainer) || !range.toString().trim()) return setSelection(null);
      const before = new Range();
      before.selectNodeContents(root); before.setEnd(range.startContainer, range.startOffset);
      const heading = [...root.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) =>
        h.contains(range.startContainer) || (h.compareDocumentPosition(range.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING)).at(-1);
      const rect = range.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return setSelection(null);
      setSelection({ quote: range.toString(), start: before.toString().length, section: heading?.textContent || '正文',
        left: Math.max(4, Math.min(window.innerWidth - 90, rect.left)), top: Math.max(4, rect.top - 35) });
    }
    capture();
    document.addEventListener('selectionchange', capture);
    window.addEventListener('scroll', capture, true);
    return () => { document.removeEventListener('selectionchange', capture); window.removeEventListener('scroll', capture, true); };
  }, [namespace, draft, article]);
  useEffect(() => { if (draft && open) input.current?.focus(); }, [draft, open]);

  // Lay out cards in document coordinates so they scroll with their passages.
  useLayoutEffect(() => {
    const panel = rail.current;
    const root = article.current;
    if (!panel || !root) return;
    function layout() {
      const origin = panel.getBoundingClientRect().top;
      const cards = [...panel.querySelectorAll('[data-review-card]')];
      const content = root.textContent;
      let bottom = panel.querySelector('header').offsetHeight;
      for (const card of cards) {
        const note = card.dataset.reviewCard === 'draft' ? draft : notes.find(n => n.id === card.dataset.reviewCard);
        const anchor = note && anchoredRange(root, note, anchoredStart(note, content));
        const rect = anchor?.getClientRects()[0];
        const gap = rect ? Math.max(8, Math.round(rect.top - origin - bottom)) : 8;
        card.style.marginTop = gap + 'px';
        bottom += gap + card.offsetHeight;
      }
    }
    layout();
    const resize = new ResizeObserver(layout);
    resize.observe(root);
    panel.querySelectorAll('header, [data-review-card]').forEach(el => resize.observe(el));
    const mutations = new MutationObserver(layout);
    mutations.observe(root, {childList:true,subtree:true});
    return () => {resize.disconnect();mutations.disconnect();};
  }, [article, notes, parsed, open, draft, active, starts]);

  useLayoutEffect(() => {
    if (!target) return;
    // A newly opened rail measures truncated previews before the next paint.
    const frame = requestAnimationFrame(() => rail.current?.querySelector('.review-target')?.scrollIntoView({block:'nearest'}));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  function refreshNotes() { setNotes(readNotes(noteNamespace(identity))); }
  function updateNote(note, patch) {
    try {
      const key = noteNamespace(identity) + note.id;
      const previous = JSON.parse(localStorage.getItem(key));
      if (!previous) { notify('这条批注已删除。'); refreshNotes(); return false; }
      if (previous.text !== note.text || category(previous) !== category(note)) {
        notify('这条记录已变化，未保存。请先保留输入，再查看最新内容。'); refreshNotes(); return false;
      }
      localStorage.setItem(key,JSON.stringify({...previous,...patch}));
      refreshNotes();
      return true;
    } catch { notify('无法保存批注，请检查本机存储空间。'); return false; }
  }
  function finishDraft() {setDraft(null);setText('');setSelection(null);}
  function changeType(note, idea) {
    if (!updateNote(note, {idea, resolved:false})) return;
    setTab(idea ? 'idea' : 'pending');
    setTarget({id:note.id});
  }
  function save() {
    if (!draft || !text.trim()) return;
    const changes = {text:text.trim(), idea:asIdea};
    if (draft.id) {
      if (asIdea !== Boolean(draft.idea)) changes.resolved = false;
      if (updateNote(draft, changes)) {
        setTab(category({...draft, ...changes}));
        finishDraft();
      }
      return;
    }
    const note = {id:crypto.randomUUID(),quote:draft.quote,start:draft.start,section:draft.section,...changes,created:Date.now(),resolved:false};
    try {
      localStorage.setItem(noteNamespace(identity)+note.id,JSON.stringify(note));
      setTab(category(note));
      refreshNotes();finishDraft();notify(asIdea ? '随想已保存' : '批注已保存');
    } catch {notify('保存失败，请保留输入内容并检查本机存储空间。');}
  }
  function finishConfirmation(confirmed) {
    setConfirmation(null);
    if (!confirmed) return;
    // The rendered notes are immutable snapshots. Recheck each one just before writing.
    const { targets, deletion, namespace: original } = confirmation;
    let changed = 0;
    try {
      if (noteNamespace(identity) !== original) {
        notify('文档路径已变化，请重新确认。');
        return;
      }
      for (const snapshot of targets) {
        const key = original + snapshot.id;
        const current = JSON.parse(localStorage.getItem(key));
        if (!current || JSON.stringify(current) !== JSON.stringify(snapshot)) continue;
        if (deletion) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify({...current, resolved:true}));
        changed++;
      }
      if (deletion) {
        if (!changed) notify('批注已变化或已删除，未执行删除。');
      } else {
        setExpanded(true);
        notify('已解决 ' + changed + ' 条批注' + (changed < targets.length ? '，已跳过发生变化的批注。' : ''));
      }
    } catch {
      notify(deletion ? '删除失败，请重试。' : '已解决 ' + changed + ' 条，其余未保存，请检查本机存储空间。');
    } finally { refreshNotes(); }
  }
  function copy(selected) {
    const content = article.current.textContent;
    const rows = readNotes(noteNamespace(identity))
      .filter(n => isPending(n) && (!selected || selected.includes(n.id)))
      .map(n => ({...n, start:anchoredStart(n, content) ?? n.start}));
    if (!rows.length) { notify('没有可复制的待处理批注。'); return; }
    const alias = localStorage.getItem(pathAlias(identity));
    const file = absolutePath || (alias ? decodeURIComponent(new URL(alias).pathname) : path);
    void copyText(reviewPrompt(file,rows),notify,'已复制 '+rows.length+' 条待处理批注');
  }

  const cards = notes.filter(n => category(n) === active && n.id !== draft?.id);
  if (draft) cards.push(draft);
  cards.sort(documentOrder);
  const tabs = [['pending','待处理',openNotes.length], ['idea','随想',ideas.length], ['resolved','已解决',resolvedCount]];
  return <div class="review-controls">
    {confirmation && <ReviewConfirmation action={confirmation} filename={path.split('/').at(-1)} onClose={finishConfirmation}/>}
    {choosing && <CopySelection notes={openNotes} onClose={()=>setChoosing(false)} onCopy={copy}/>}
    {detail && <ReviewDialog title={detail.title} onClose={()=>setDetail(null)}>
      <div class="review-scroll review-full">{detail.text}</div>
      <form method="dialog"><button value="cancel">关闭</button></form>
    </ReviewDialog>}
    <button class="toolbar-button" title="待处理批注数 / 批注总数" aria-expanded={open}
      onClick={()=>setExpanded(!open)}>批注 {openNotes.length}/{notes.length-ideas.length}</button>
    <div class="review-copy">
      <button class="review-primary" disabled={!openNotes.length} onClick={()=>copy()}>复制给 Agent ({openNotes.length})</button>
      <button class="review-primary" disabled={!openNotes.length} aria-label="选择批注…" title="选择批注…"
        aria-haspopup="dialog" onClick={()=>setChoosing(true)}>▾</button>
    </div>
    {selection && !draft && <button class="review-primary review-add" style={{left:selection.left,top:selection.top}} onPointerDown={e=>e.preventDefault()} onClick={()=>{
      setDraft(selection);setSelection(null);setTab('pending');setAsIdea(false);setExpanded(true);setText('');setTarget(null);
    }}>写批注</button>}
    {open && margin.current && createPortal(<aside class="review-margin-content" ref={rail} aria-label="文档批注">
      <header>
        {tabs.map(([key,label,count]) => <button key={key} disabled={Boolean(draft)} aria-pressed={active===key}
          onClick={()=>{setTab(key);setTarget(null);}}>{label} {count}</button>)}
        {active === 'pending' && <button class="review-bulk" disabled={!openNotes.length || Boolean(draft)}
          onClick={()=>setConfirmation({namespace, targets:openNotes})}>全部解决…</button>}
        <button aria-label="收起批注" onClick={()=>setExpanded(false)}>×</button>
      </header>
      {!cards.length && <p>{active==='resolved'?'还没有已解决的批注。':'选中原文，再点「写批注」。'}</p>}
      {cards.map(note => {
        const editing = note === draft;
        const idea = editing ? asIdea : note.idea;
        const kind = idea ? '随想' : '批注';
        return <section key={note.id || 'draft'} data-review-card={note.id || 'draft'} data-idea={Boolean(idea)}
          class={'review-card' + (hovered.includes(note.id) ? ' review-hover' : '') + (target && target.id === note.id ? ' review-target' : '')}>
          <small>{note.section} · {note.created ? new Date(note.created).toLocaleDateString() : '新'+kind}</small>
          <Preview quote text={note.quote} onExpand={()=>setDetail({title:'引用原文', text:note.quote})}/>
          {editing ? <>
            <div class="review-type">
              <button aria-pressed={!idea} onClick={()=>setAsIdea(false)}>批注</button>
              <button aria-pressed={idea} onClick={()=>setAsIdea(true)}>随想</button>
            </div>
            <textarea ref={input} aria-label="批注意见" value={text} onInput={e=>setText(e.currentTarget.value)}
              onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))save();}}/>
            <button class="review-primary" disabled={!text.trim()} onClick={save}>保存{kind}</button><button onClick={finishDraft}>取消</button></> :
            <><Preview text={note.text} onExpand={()=>setDetail({title:kind+'全文',text:note.text})}/>
            <div class="review-card-actions">
              <button disabled={Boolean(draft)} onClick={()=>{setTab(active);setDraft(note);setAsIdea(Boolean(idea));setText(note.text);}}>编辑</button>
              {!idea && <button disabled={Boolean(draft)} onClick={()=>updateNote(note,{resolved:!note.resolved})}>{note.resolved?'重新打开':'解决'}</button>}
              <button disabled={Boolean(draft)} onClick={()=>changeType(note,!idea)}>{idea?'转为批注':'转为随想'}</button>
              <button class="review-delete" disabled={Boolean(draft)} onClick={()=>setConfirmation({namespace, targets:[note], deletion:true})}>删除…</button>
            </div></>}
        </section>;
      })}
    </aside>,margin.current)}
  </div>;
}
