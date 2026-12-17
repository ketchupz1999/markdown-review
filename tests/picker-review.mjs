import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';

const extension = path.resolve('dist');
const browser = await chromium.launchPersistentContext('', {
  channel: 'chromium', executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  headless: true, viewport: {width: 1450, height: 910},
  args: ['--load-extension='+extension, '--disable-extensions-except='+extension]
});
try {
  const worker = browser.serviceWorkers()[0] || await browser.waitForEvent('serviceworker');
  const page = await browser.newPage();
  await browser.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(new URL('reader.html',worker.url()).href);
  const button = (name, root=page) => root.getByRole('button',{name,exact:true});
  const bulk = button('全部解决…');
  const dialog = page.getByRole('dialog');
  const stored = () => page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
    .filter(([key])=>key.startsWith('md-review:note:')).map(([key,value])=>[key,JSON.parse(value)])));
  async function checkCancel(trigger, details, screenshot) {
    const before = await stored();
    for (const escape of [false,true]) {
      await trigger.click();
      await expect(dialog).toContainText(details);
      await expect(button('取消',dialog)).toBeFocused();
      if (escape) await page.keyboard.press('Escape');
      else {
        await page.screenshot({path:'.test-output/'+screenshot+'.png'});
        await button('取消',dialog).click();
      }
      await expect(dialog).toHaveCount(0);
      assert.deepEqual(await stored(),before);
    }
    await trigger.click();
  }
  // The test supplies genuine browser filesystem handles in place of the native OS chooser.
  async function choose(directory) {
    await page.evaluate(async dir => {
      const root = await navigator.storage.getDirectory();
      const folder = await root.getDirectoryHandle(dir, {create:true});
      const handle = await folder.getFileHandle('20260205.md', {create:true});
      const file = await handle.getFile();
      if (!file.size) {
        const writer = await handle.createWritable();
        await writer.write('# 阅读批注\n\n本段用于核对选段。\n\n| 项目 |\n| --- |\n| 表格里的原文 |');
        await writer.close();
      }
      window.showDirectoryPicker = async () => folder;
      window.showOpenFilePicker = async () => [handle];
    },directory);
    await page.getByRole('button',{name:'打开单个文件',exact:true}).click();
    await expect(page.locator('article h1')).toHaveText('阅读批注');
  }
  async function annotate(selector, text) {
    const line = page.locator(selector).first();
    await line.scrollIntoViewIfNeeded();
    const rect = await line.evaluate(el => {
      const range = new Range(); range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      return {left:r.left, right:r.right, y:r.top+r.height/2};
    });
    await page.mouse.move(rect.left,rect.y);
    await page.mouse.down();
    await page.mouse.move(rect.right+1,rect.y,{steps:12});
    await page.mouse.up();
    await page.getByRole('button',{name:'写批注',exact:true}).click();
    await expect(bulk).toBeDisabled();
    await page.getByRole('textbox',{name:'批注意见'}).fill(text);
    await page.getByRole('button',{name:'保存批注'}).click();
  }
  await choose('A');
  await expect(page.getByRole('button',{name:'批注 0/0',exact:true})).toBeVisible();
  await expect(page.locator('.review-path')).toContainText('相对路径');
  await annotate('article p','第一条意见');
  await annotate('article td','第二条意见');
  // Older stored records have no resolution flag. They must still export as open comments.
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage).filter(k=>k.startsWith('md-review:note:'))) {
      const value=JSON.parse(localStorage.getItem(key));
      delete value.resolved;
      localStorage.setItem(key, JSON.stringify(value));
    }
  });
  await page.reload();
  await expect(page.getByRole('button',{name:'批注 2/2',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'复制给 Agent'}).click();
  let output = await page.evaluate(()=>navigator.clipboard.readText());
  for (const value of ['20260205.md','本段用于核对选段。','表格里的原文','第一条意见','第二条意见']) assert.ok(output.includes(value));
  assert.equal(output, [
    "I've left review comments on `20260205.md`. Please revise the document to address them.",
    "",
    "Edit the file directly. Don't add annotations, comments, or replies — just make the changes.",
    "If you disagree with a comment or need clarification, tell me instead of guessing.",
    "", '1. On: "本段用于核对选段。"', '   > 第一条意见',
    "", '2. On: "表格里的原文"', '   > 第二条意见'
  ].join('\n'));
  const first = page.locator('.review-card').filter({hasText:'本段用于核对选段。'});
  const paragraph = await page.locator('article p').first().boundingBox();
  const card = await first.boundingBox();
  assert.ok(card.x >= paragraph.x + paragraph.width && Math.abs(card.y - paragraph.y) < 20);
  await first.getByRole('button',{name:'编辑',exact:true}).click();
  await expect(bulk).toBeDisabled();
  await first.getByRole('textbox').fill('修改后的意见');
  await first.getByRole('button',{name:'保存批注'}).click();
  await first.getByRole('button',{name:'解决',exact:true}).click();
  await expect(page.getByRole('button',{name:'复制给 Agent (1)',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'复制给 Agent (1)',exact:true}).click();
  const pending = await page.evaluate(()=>navigator.clipboard.readText());
  assert.ok(pending.includes('第二条意见') && !pending.includes('修改后的意见'));
  await page.reload();
  await page.getByRole('button',{name:'已解决 1',exact:true}).click();
  await expect(first).toContainText('修改后的意见');
  await first.getByRole('button',{name:'重新打开'}).click();
  await page.getByRole('button',{name:'待处理 2',exact:true}).click();
  await expect(first).toContainText('修改后的意见');
  await choose('B');
  await expect(page.getByRole('button',{name:'批注 0/0',exact:true})).toBeVisible();
  await choose('A');
  await expect(page.getByRole('button',{name:'批注 2/2',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'选择所在文件夹',exact:true}).click();
  await expect(page.getByRole('button',{name:'20260205.md',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'批注 2/2',exact:true})).toBeVisible();
  await page.getByRole('tab',{name:'最近事项'}).click();
  await page.getByRole('combobox',{name:'最近事项范围'}).selectOption('directory');
  await expect(page.locator('.recent-row')).toHaveCount(1);
  await page.locator('.recent-row').click();
  await expect(page.getByRole('button',{name:'批注 2/2',exact:true})).toBeVisible();
  await page.getByRole('tab',{name:'文件',exact:true}).click();
  await expect(page.getByText('第二条意见',{exact:true})).toBeVisible();
  await page.screenshot({path:'.test-output/picker-review.png'});
  assert.equal(await page.evaluate(()=>CSS.highlights.get('md-review').size),2);
  const remove = button('删除…',first);
  assert.ok((await remove.boundingBox()).x > (await button('解决',first).boundingBox()).x + 70);
  await checkCancel(remove,/修改后的意见.*删除后无法恢复/,'review-delete');
  await button('确认删除',dialog).click();
  await expect(page.locator('.review-card')).toHaveCount(1);
  await expect(page.locator('.review-card')).toContainText('第二条意见');
  await page.reload();
  await expect(page.getByRole('button',{name:'批注 1/1',exact:true})).toBeVisible();
  await expect(first).toHaveCount(0);
  // The compatibility input returns only a File. Restore its selected copy after a reload.
  await page.locator('input[type=file]').setInputFiles({name:'import.md',mimeType:'text/markdown',buffer:Buffer.from('# 导入测试\n\n通过文件输入框阅读。')});
  await expect(page.locator('article h1')).toHaveText('导入测试');
  await expect(page.getByRole('button',{name:'批注 0/0',exact:true})).toBeVisible();
  await annotate('article p','导入意见');
  await page.reload();
  await expect(page.getByRole('button',{name:'批注 1/1',exact:true})).toBeVisible();
  const [key, sample] = Object.entries(await stored()).find(([,note])=>note.text==='导入意见');
  const prefix = key.slice(0,-sample.id.length);
  await page.evaluate(({prefix,sample})=>{
    for (let i=1;i<=12;i++) {
      const id = 'test-'+i;
      localStorage.setItem(prefix+id,JSON.stringify({...sample,id,created:sample.created+i,text:'样例意见 '+i,resolved:i===12}));
    }
  },{prefix,sample});
  await page.reload();
  await expect(button('待处理 12')).toBeVisible();
  const header = page.locator('.review-margin-content header');
  const bounds = await header.boundingBox();
  assert.ok((await page.locator('.review-card').first().boundingBox()).y >= bounds.y+bounds.height);
  await page.setViewportSize({width:375,height:740});
  assert.ok(await header.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
  await page.setViewportSize({width:1450,height:910});
  const expected = await stored();
  await checkCancel(bulk,/import\.md.*12 条待处理批注/,'review-bulk');
  await button('全部解决',dialog).click();
  await expect(bulk).toBeDisabled();
  await expect(button('已解决 13')).toBeVisible();
  for (const [k,note] of Object.entries(expected)) if (k.startsWith(prefix)) note.resolved=true;
  assert.deepEqual(await stored(),expected);
  await page.reload();
  await button('批注 0/13').click();
  await button('已解决 13').click();
  await expect(bulk).toHaveCount(0);
  await button('重新打开',page.locator('.review-card').filter({hasText:'导入意见'})).click();
  await button('待处理 1').click();
  await button('复制给 Agent (1)').click();
  const reopened = await page.evaluate(()=>navigator.clipboard.readText());
  assert.ok(reopened.includes('导入意见') && !reopened.includes('样例意见') && !reopened.includes('第二条意见'));

  // Another tab edits one pending comment and adds one while the dialog is open.
  await button('已解决 12').click();
  await button('重新打开').first().click();
  await button('待处理 2').click();
  const other = await browser.newPage();
  await other.goto(new URL('reader.html',worker.url()).href);
  await page.bringToFront();
  await bulk.click();
  await other.evaluate(({key,prefix,sample})=>{
    localStorage.setItem(key,JSON.stringify({...sample,text:'另一个标签修改'}));
    localStorage.setItem(prefix+'new',JSON.stringify({...sample,id:'new',text:'另一个标签新增'}));
  },{key,prefix,sample});
  await expect(dialog).toContainText('2 条待处理');
  await button('全部解决',dialog).click();
  await expect(page.locator('.review-card p')).toHaveCount(2);
  assert.deepEqual((await page.locator('.review-card p').allTextContents()).sort(),['另一个标签修改','另一个标签新增']);
  await button('切换深色主题').click();
  await page.setViewportSize({width:375,height:740});
  await button('删除…',page.locator('.review-card').filter({hasText:'另一个标签修改'})).click();
  await expect(dialog).toContainText('另一个标签修改');
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth));
  await other.evaluate(({key,sample})=>localStorage.setItem(key,JSON.stringify({...sample,text:'更新后的意见'})),{key,sample});
  await button('确认删除',dialog).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.review-card p').filter({hasText:'更新后的意见'})).toBeVisible();
  assert.equal((await stored())[key].text,'更新后的意见');
  await other.close();
  await page.setViewportSize({width:1450,height:910});
  await button('切换浅色主题').click();
  const sections = Array.from({length:19},(_,i)=>[
    '## 第 '+(i+1)+' 节 · 阅读记录',
    '本节记录第 '+(i+1)+' 次阅读时的修改意见。',
    '先看标题和摘要，再核对正文中的引用。',
    '将需要补充的内容标在对应段落旁边。',
    '完成修改后，逐条检查是否还有遗漏。',
    '保留已解决的意见，方便后续查阅。',
    '下一节继续核对文中引用的位置。'
  ].join('\n\n'));
  await page.locator('input[type=file]').setInputFiles({name:'长文.md',mimeType:'text/markdown',
    buffer:Buffer.from('# 长文批注\n\n'+sections.join('\n\n'))});
  await expect(page.locator('article h2')).toHaveCount(19);
  await annotate('article p','长文意见');
  const [seedKey,seed] = Object.entries(await stored()).find(([,n])=>n.text==='长文意见');
  await page.evaluate(({seedKey,seed})=>{
    const content = document.querySelector('article').textContent;
    document.querySelectorAll('article h2').forEach((heading,i)=>{
      const quote = heading.nextElementSibling.textContent;
      const id = i ? 'long-'+i : seed.id;
      localStorage.setItem(seedKey.slice(0,-seed.id.length)+id,JSON.stringify({...seed,id,quote,
        section:heading.textContent,start:content.indexOf(quote),text:'已核对第 '+(i+1)+' 节的引用。',resolved:true}));
    });
  },{seedKey,seed});
  await page.reload();
  await expect(button('批注 0/19')).toBeVisible();
  const pane = page.locator('.reading-pane');
  const passage = page.locator('article h2 + p').nth(9);
  const middle = page.locator('[data-review-card="long-9"]');
  await passage.evaluate(el=>el.scrollIntoView({block:'center'}));
  const scrollTop = () => pane.evaluate(el=>el.scrollTop);
  const position = await scrollTop();
  assert.ok(position > 1000);
  async function checkPinned() {
    assert.equal(await scrollTop(),position);
    assert.equal((await header.boundingBox()).y,(await pane.boundingBox()).y);
    assert.ok(await header.evaluate(el=>el.scrollWidth<=el.clientWidth && el.clientHeight<50));
  }
  await button('批注 0/19').click();
  await checkPinned();
  await expect(bulk).toBeDisabled();
  await page.screenshot({animations:'disabled',path:'.test-output/review-middle-empty.png'});
  await button('已解决 19').click();
  await checkPinned();
  assert.ok(Math.abs((await middle.boundingBox()).y-(await passage.boundingBox()).y)<10);
  await page.screenshot({animations:'disabled',path:'.test-output/review-middle-resolved.png'});
  await button('重新打开',middle).click();
  await expect(button('批注 1/19')).toBeVisible();
  await button('待处理 1').click();
  await checkPinned();
  await expect(bulk).toBeEnabled();
  assert.ok(Math.abs((await middle.boundingBox()).y-(await passage.boundingBox()).y)<10);
  await page.screenshot({animations:'disabled',path:'.test-output/review-middle-pending.png'});
  await button('收起批注').click();
  await expect(header).toHaveCount(0);
  assert.equal(await scrollTop(),position);
  await button('批注 1/19').click();
  await checkPinned();
  await pane.evaluate(el=>el.scrollTop=el.scrollHeight);
  assert.equal((await header.boundingBox()).y,(await pane.boundingBox()).y);
  await page.setViewportSize({width:901,height:740});
  assert.ok(await header.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await button('收起侧边栏').click();
  await page.setViewportSize({width:375,height:740});
  await passage.evaluate(el=>el.scrollIntoView({block:'center'}));
  await button('已解决 18').click();
  const overlay = page.locator('.review-margin');
  const initialY = (await header.boundingBox()).y;
  assert.ok(await overlay.evaluate(el=>{
    el.scrollTop=el.scrollHeight/2;
    return el.scrollTop>0 && el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth;
  }));
  assert.equal((await header.boundingBox()).y,initialY);
  await page.screenshot({animations:'disabled',path:'.test-output/review-middle-narrow.png'});
  await button('待处理 1').click();
  await expect(middle).toBeInViewport();
  await button('收起批注').click();
  await expect(header).toHaveCount(0);
  console.log('PASS long document: sticky header, 0/19 and 1/19, anchored cards, collapse, end and narrow overlay.');
  console.log('PASS review confirmations, 12 pending notes, isolation, reopen, pending-only copy and concurrent changes.');
  console.log('PASS picker without absolute path: two annotations, reloaded highlights/notes, exported quotes and opinions, same-name isolation, directory switch preserves the reviewed file.');
} finally {await browser.close();}
