import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { reviewPrompt } from '../src/review-prompt.js';

const extension = path.resolve('dist');
const browser = await chromium.launchPersistentContext('', {
  channel:'chromium', executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  headless:true, viewport:{width:1440,height:920},
  args:['--load-extension='+extension,'--disable-extensions-except='+extension]
});
const page = await browser.newPage();
page.setDefaultTimeout(4500);
const button = (name, root=page) => root.getByRole('button',{name,exact:true});
const dialog = page.getByRole('dialog');
const cards = page.locator('.review-card');
const paragraphs = page.locator('article p');
const shot = name => page.screenshot({path:'.test-output/ideas-'+name+'.png',animations:'disabled'});
const read = () => page.evaluate(()=>navigator.clipboard.readText());
const stored = () => page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('md-review:note:'))
  .map(([key,value])=>({key,...JSON.parse(value)})));
const row = text => cards.filter({hasText:text});
const quote = '先读一遍全文，找出真正让人停下来的地方。把疑问记在段落旁，读完再决定是否修改。'.repeat(4);
const long = '开头先讲清楚这份指南适合谁读。\n'+'把这一段的阅读建议放进第一次审稿的例子里，读者更容易照着做。'.repeat(35)+'全文结束。';
const thought = '个人随想：下次和同事一起试试。\n'+'还可以讨论哪些内容适合留在自己的笔记里。'.repeat(8);
const four = '第一行\n第二行\n第三行\n第四行';
async function draft(index,text,idea=false) {
  await paragraphs.nth(index).evaluate(el=>window.getSelection().selectAllChildren(el));
  await button('写批注').click();
  await expect(button('批注')).toHaveAttribute('aria-pressed','true');
  if (idea) await button('随想').click();
  await page.getByRole('textbox',{name:'批注意见'}).fill(text);
}
async function add(index,text,idea=false) {
  await draft(index,text,idea);
  await button(idea?'保存随想':'保存批注').click();
  await expect(row(text.split('\n')[0])).toBeVisible();
}
async function point(index) {
  return paragraphs.nth(index).evaluate(el=>{
    const r = new Range(); r.selectNodeContents(el);
    const rect = r.getClientRects()[0];
    return [rect.left+14,rect.top+rect.height/2];
  });
}
async function fits() {
  for (const sel of ['.toolbar','.review-margin-content header','.review-margin','.review-card','dialog[open]']) {
    assert.ok(await page.locator(sel).evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1 &&
      el.getBoundingClientRect().right<=innerWidth+1)),sel);
  }
}
try {
  const worker = browser.serviceWorkers()[0] || await browser.waitForEvent('serviceworker');
  const url = new URL('reader.html',worker.url()).href;
  await browser.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto(url);
  const md = ['# 如何读一份初稿',quote,'批注写给作者，随想留给自己。','读完后，把相关的意见放在一起处理。',
    '## 第二遍阅读','先检查开头，再核对例子。','看看结尾有没有回答开头的问题。','[参考链接](https://example.com/)'].join('\n\n');
  await page.locator('input[type=file]').setInputFiles({name:'审稿笔记.md',mimeType:'text/markdown',buffer:Buffer.from(md)});
  await expect(paragraphs).toHaveCount(6);
  await add(1,four);
  await add(0,long);
  const first = cards.first(), second = cards.nth(1);
  const more = button('展开全文 · '+Array.from(long).length+' 字',first);
  await expect(more).toBeVisible();
  await expect(second.locator('.review-more')).toHaveCount(0);
  const before = await second.boundingBox();
  assert.ok(before.y+before.height<920 && before.y-(await first.boundingBox()).y<310);
  await shot('long');
  await more.click();
  await expect(dialog.locator('.review-full')).toHaveText(long);
  assert.ok(await dialog.locator('.review-full').evaluate(el=>el.scrollHeight>el.clientHeight));
  assert.deepEqual(await second.boundingBox(),before);
  await shot('full');
  await page.keyboard.press('Escape');
  await button('展开引用',first).click();
  await expect(dialog.locator('.review-full')).toHaveText(quote);
  await button('关闭').click();
  assert.deepEqual(await second.boundingBox(),before);
  await page.mouse.move(...await point(1));
  await expect(second).toHaveClass(/review-hover/);
  await page.mouse.click(...await point(1));
  await expect(second).toHaveClass(/review-target/);
  await add(1,'同段另一条');
  await page.mouse.move(...await point(1));
  await expect(page.locator('.review-hover')).toHaveCount(2);
  for (const note of [second,row('同段另一条')]) {
    await page.mouse.click(...await point(1));
    await expect(note).toHaveClass(/review-target/);
  }
  await draft(3,'草稿保留');
  await page.mouse.click(...await point(0));
  await expect(page.getByRole('textbox')).toHaveValue('草稿保留');
  await button('取消').click();
  await add(2,thought,true);
  await page.reload();
  await button('随想 1').click();
  await expect(button('解决')).toHaveCount(0);
  await expect(cards.locator('.review-more')).toHaveCount(1);
  assert.equal(await page.evaluate(()=>CSS.highlights.get('md-idea').size),1);
  await shot('thought');
  await button('转为批注').click();
  await expect(button('待处理 4')).toHaveAttribute('aria-pressed','true');
  await button('编辑',row('个人随想')).click();
  await button('随想').click();
  await button('保存随想').click();
  await expect(button('随想 1')).toHaveAttribute('aria-pressed','true');
  const idea = (await stored()).find(n=>n.idea);
  assert.equal(idea.resolved,false);
  assert.ok(!reviewPrompt('example.md',[idea]).includes('个人随想'));
  await add(3,'已结项');
  await button('解决',row('已结项')).click();
  await expect(button('已解决 1')).toBeVisible();
  await button('复制给 Agent (3)').click();
  const all = await read();
  assert.ok(all.includes('同段另一条') && !all.includes('个人随想') && !all.includes('已结项'));
  const snapshot = await stored();
  await button('选择批注…').click();
  const boxes = dialog.getByRole('checkbox');
  await expect(boxes).toHaveCount(3);
  await expect(button('复制',dialog)).toBeDisabled();
  await boxes.first().check();
  await button('取消',dialog).click();
  assert.equal(await read(),all);
  await button('选择批注…').click();
  await expect(dialog).toContainText('已选 0 条');
  await boxes.nth(1).check();
  await boxes.first().check();
  await expect(dialog).toContainText('已选 2 条');
  await shot('selection');
  await button('复制',dialog).click();
  const selected = await read();
  assert.ok(selected.includes(quote) && selected.includes(long.replaceAll('\n','\n   > ')) &&
    selected.indexOf('全文结束')<selected.indexOf('第一行') && !/个人随想|已结项|同段另一条/.test(selected));
  assert.deepEqual(await stored(),snapshot);
  await button('收起侧边栏').click();
  await page.setViewportSize({width:375,height:740});
  await fits();
  await shot('narrow');
  await button('选择批注…').click();
  await boxes.first().check();
  await boxes.nth(2).check();
  await fits();
  await shot('narrow-selection');
  const other = await browser.newPage();
  await other.goto(url);
  await page.bringToFront();
  const convert = text => other.evaluate(key=>{
    const note = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...note,idea:true}));
  },snapshot.find(n=>n.text===text).key);
  await convert('同段另一条');
  await expect(dialog).toContainText('已选 1 条');
  await button('复制',dialog).click();
  const concurrent = await read();
  assert.ok(concurrent.includes('全文结束') && !/第一行|同段另一条|个人随想|已结项/.test(concurrent));
  await button('全部解决…').click();
  await expect(dialog).toContainText('2 条待处理');
  await convert(four);
  await button('全部解决',dialog).click();
  await expect(button('随想 3')).toBeVisible();
  await expect(button('已解决 2')).toBeVisible();
  assert.ok((await stored()).every(n=>n.idea ? !n.resolved : n.resolved));
  await expect(button('复制给 Agent (0)')).toBeDisabled();
  await page.setViewportSize({width:1440,height:920});
  await button('随想 3').click();
  await button('编辑',row('个人随想')).click();
  await button('批注').click();
  await page.getByRole('textbox').fill('仍在编辑的草稿');
  await other.evaluate(key=>{
    const note = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...note,text:'另一页的新正文'}));
  },idea.key);
  await button('保存批注').click();
  await expect(page.getByRole('textbox')).toHaveValue('仍在编辑的草稿');
  await expect(page.locator('.toast')).toContainText('已变化');
  const fresh = (await stored()).find(n=>n.key===idea.key);
  assert.ok(fresh.idea && fresh.text==='另一页的新正文');
  await button('取消').click();
  await expect(row('另一页的新正文')).toBeVisible();
  // Simulate a write immediately before the click, before any storage event can render.
  await page.evaluate(key=>{
    const note = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...note,text:'转换前的修改'}));
  },idea.key);
  await button('转为批注',row('另一页的新正文')).click();
  await expect(row('转换前的修改')).toBeVisible();
  assert.ok((await stored()).find(n=>n.key===idea.key).idea);
  await other.close();

  // Many cards above one unique passage push its card well below the viewport.
  const seed = snapshot.find(n=>n.text===long);
  await page.evaluate(({key,id,...note})=>{
    const prefix = key.slice(0,-id.length);
    for (let i=0;i<10;i++) {
      const id = 'crowd-'+i;
      localStorage.setItem(prefix+id,JSON.stringify({...note,id,text:'相邻批注 '+i}));
    }
    const last = document.querySelectorAll('article p')[4].textContent;
    localStorage.setItem(prefix+'last',JSON.stringify({...note,id:'last',text:'目标卡片',quote:last,
      start:document.querySelector('article').textContent.indexOf(last)}));
  },seed);
  await page.reload();
  await expect(button('待处理 11')).toBeVisible();
  const last = row('目标卡片');
  for (const collapse of [false,false,true]) {
    await page.locator('.reading-pane').evaluate(el=>el.scrollTop=0);
    await expect(last).not.toBeInViewport();
    if (collapse) await button('收起批注').click();
    await page.mouse.click(...await point(4));
    await expect(last).toBeInViewport({ratio:0.98});
  }
  console.log('PASS repeated and collapsed location, stale draft and conversion protection');

  // Edit the actual test file between annotations. The earlier note's saved offset
  // is now smaller than the offset of the newly inserted passage above it.
  const original = '# 初稿顺序\n\n保留的原文。';
  async function writeDocument(source) {
    await page.evaluate(async content=>{
      const dir = await navigator.storage.getDirectory();
      const file = await dir.getFileHandle('顺序.md',{create:true});
      const writer = await file.createWritable();
      await writer.write(content);
      await writer.close();
      window.showOpenFilePicker = async () => [file];
    },source);
  }
  await writeDocument(original);
  await button('打开单个文件').click();
  await expect(paragraphs.first()).toHaveText('保留的原文。');
  await add(0,'原有批注');
  const old = (await stored()).find(n=>n.text==='原有批注');
  await writeDocument(original.replace('保留的原文。','前言。'.repeat(60)+'\n\n新增的原文。\n\n保留的原文。'));
  await button('刷新文件和目录').click();
  await expect(paragraphs.nth(1)).toHaveText('新增的原文。');
  await add(1,'新增批注');
  const after = await stored();
  assert.ok(old.start < after.find(n=>n.text==='新增批注').start);
  await expect(cards.locator('p')).toHaveText(['新增批注','原有批注']);
  await button('复制给 Agent (2)').click();
  const current = await read();
  assert.ok(current.includes('新增批注') && current.indexOf('新增批注') < current.indexOf('原有批注'));
  await button('选择批注…').click();
  await expect(dialog.locator('label')).toContainText(['新增批注','原有批注']);
  await boxes.last().check();
  await boxes.first().check();
  await button('复制',dialog).click();
  assert.equal(await read(),current);
  assert.deepEqual((await stored()).find(n=>n.key===old.key),old);
  await button('全部解决…').click();
  await button('全部解决',dialog).click();
  await expect(button('已解决 2')).toBeVisible();
  assert.deepEqual((await stored()).find(n=>n.key===old.key),{...old,resolved:true});
  console.log('PASS updated document order for cards, choices, both clipboard paths and unchanged stored offsets');
  console.log('PASS four-line limit, stable cards, quote and full text, hover, overlaps, drafts, ideas, selective clipboard, tab changes, bulk and narrow layout');
} catch (error) {
  await shot('failure');
  throw error;
} finally { await browser.close(); }
