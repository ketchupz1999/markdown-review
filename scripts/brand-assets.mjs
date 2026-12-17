import { Resvg } from '@resvg/resvg-js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

const brand = new URL('../docs/brand/', import.meta.url);
const store = new URL('../docs/chrome-store/assets/', import.meta.url);
await mkdir(brand, { recursive: true }); await mkdir(store, { recursive: true });
const owlDataURI = `data:image/png;base64,${(await readFile(new URL('icon-512.png', brand))).toString('base64')}`;
const owl = (x, y, size, rx = 24) => `<defs><clipPath id="owl-${x}-${y}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${rx}" ry="${rx}"/></clipPath></defs><image href="${owlDataURI}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#owl-${x}-${y})"/>`;
const svg = (width, height, content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;

// 以 RGB PNG 导出不透明宣传图，符合商店的图片格式要求。
function rgbPNG(image) {
  const { width, height, pixels } = image;
  const scanlines = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const input = (y * width + x) * 4, output = y * (width * 3 + 1) + 1 + x * 3;
    scanlines[output] = pixels[input]; scanlines[output + 1] = pixels[input + 1]; scanlines[output + 2] = pixels[input + 2];
  }
  function chunk(type, data) {
    const typeBytes = Buffer.from(type), length = Buffer.alloc(4), checksum = Buffer.alloc(4);
    let crc = 0xffffffff;
    for (const byte of Buffer.concat([typeBytes, data])) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    length.writeUInt32BE(data.length); checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([length, typeBytes, data, checksum]);
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(width); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('IDAT', deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))]);
}

const paper = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">
<rect x="12" y="-10" width="178" height="194" rx="13" fill="#9baeea" opacity=".4"/>
<rect width="178" height="194" rx="13" fill="#fff"/>
<path d="M24 30h78M24 45h124M24 56h99" stroke="#d9dfef" stroke-width="5" stroke-linecap="round"/>
<rect x="24" y="80" width="48" height="30" rx="6" fill="#e9edf9" stroke="#8b9ddb"/>
<rect x="109" y="80" width="45" height="30" rx="6" fill="#e9edf9" stroke="#8b9ddb"/>
<path d="M73 95h30m-6-4 6 4-6 4" fill="none" stroke="#6c80c4" stroke-width="2"/>
<path d="M24 136h124M24 148h102M24 160h112" stroke="#d9dfef" stroke-width="4" stroke-linecap="round"/>
</g>`;
const bannerContent = (owlMarkup) => `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="480" viewBox="0 0 1440 480">
<rect width="1440" height="480" fill="#f5f0e5"/>
<rect x="0" y="0" width="1440" height="8" fill="#c33219"/>
<rect x="48" y="40" width="96" height="96" rx="20" fill="#183823" opacity=".14" transform="translate(0 5)"/>
${owlMarkup(48, 40, 96, 20)}
<path d="M162 68h26l-4 14h-26z" fill="#c33219"/><path d="M188 68h7l-4 14h-7z" fill="#c33219"/>
<text x="206" y="81" font-family="Menlo, PingFang SC, monospace" font-size="17" fill="#423a32" letter-spacing="1.2">MD REVIEW</text>
<text x="162" y="114" font-family="Helvetica Neue, PingFang SC, sans-serif" font-size="16" fill="#776c5e">本地阅读与批注</text>
<text x="45" y="232" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="108" fill="#27201e" letter-spacing="-4">Markdown</text>
<text x="45" y="340" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="132" fill="#b13724" font-style="italic" letter-spacing="-4">Review</text>
<text x="52" y="402" font-family="Helvetica Neue, PingFang SC, sans-serif" font-size="26" fill="#231e1e">在 Markdown 和 HTML 上写批注。</text>
<text x="52" y="438" font-family="Helvetica Neue, PingFang SC, sans-serif" font-size="26" fill="#231e1e">勾选修改意见，复制给 Agent。</text>
<g transform="rotate(-3 1020 248)">
<rect x="650" y="66" width="900" height="460" fill="#d6cbb5" opacity=".55"/>
<rect x="635" y="52" width="900" height="460" fill="#fffaf0" stroke="#c8baa4"/>
<path d="M687 104H1440" stroke="#bfb29e"/>
<text x="688" y="92" font-family="Menlo, PingFang SC, monospace" font-size="20" fill="#776c5e">文档管理.md</text>
<text x="685" y="183" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="55" fill="#231e1e">文件保留期限</text>
<text x="688" y="242" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="33" fill="#231e1e">上传的文件</text>
<path d="M683 253l235-2 3 39-239 2z" fill="#f0cc55"/>
<text x="688" y="283" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="38" fill="#231e1e">30 天后删除。</text>
<path d="M681 296q125 5 237-1" fill="none" stroke="#be3c29" stroke-width="3"/>
<path d="M925 272 C977 273 964 213 1024 219 M1011 211l14 8-15 7" fill="none" stroke="#b93726" stroke-width="3"/>
<path d="M1039 183v118" stroke="#b93726" stroke-width="3"/>
<text x="1059" y="207" font-family="Menlo, PingFang SC, monospace" font-size="14" fill="#a03221" letter-spacing="1.6">批注</text>
<text x="1059" y="247" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="33" fill="#9f3020" font-style="italic">从上传算起，</text>
<text x="1059" y="284" font-family="Baskerville, Georgia, PingFang SC, serif" font-size="33" fill="#9f3020" font-style="italic">还是最后编辑？</text>
<path d="M686 346h459M686 365h520M686 384h354" stroke="#d8cebc" stroke-width="5"/>
</g></svg>`;
const linkedOwl = (x, y, size, rx = 20) => `<defs><clipPath id="owl-${x}-${y}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${rx}" ry="${rx}"/></clipPath></defs><image href="icon-512.png" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#owl-${x}-${y})"/>`;
await writeFile(new URL('banner.svg', brand), bannerContent(linkedOwl));
await writeFile(new URL('banner.png', brand), rgbPNG(new Resvg(bannerContent(owl), { font: { loadSystemFonts: true } }).render()));

const social = svg(1280, 640, `<rect width="1280" height="640" fill="#f5f0e5"/>
<rect x="0" y="0" width="1280" height="12" fill="#c33219"/>
<rect x="76" y="138" width="240" height="240" rx="40" fill="#183823" opacity=".15" transform="translate(0 10)"/>
${owl(76, 138, 240, 40)}
<path d="M356 164h28l-5 15h-28z" fill="#c33219"/><path d="M384 164h8l-5 15h-8z" fill="#c33219"/>
<text x="404" y="178" font-family="Menlo, monospace" font-size="18" fill="#423a32" letter-spacing="1.4">LOCAL MARKDOWN &amp; HTML</text>
<text x="352" y="276" font-family="Baskerville, Georgia, serif" font-size="94" fill="#27201e" letter-spacing="-3">Markdown</text>
<text x="352" y="378" font-family="Baskerville, Georgia, serif" font-size="116" fill="#b13724" font-style="italic" letter-spacing="-3">Review</text>
<text x="76" y="468" font-family="Helvetica Neue, PingFang SC, sans-serif" font-size="30" fill="#231e1e">Annotate local Markdown &amp; HTML in Chrome.</text>
<text x="76" y="512" font-family="Helvetica Neue, PingFang SC, sans-serif" font-size="26" fill="#6d6356">Copy structured review comments straight to your AI agent.</text>
<rect x="76" y="556" width="660" height="2" fill="#dfd6c5"/>
<text x="76" y="592" font-family="Menlo, monospace" font-size="15" letter-spacing="1.2" fill="#7d7466">github.com/ketchupz1999/markdown-review</text>
<g transform="translate(868 118) rotate(-2 170 210)">
<rect x="14" y="16" width="330" height="420" rx="18" fill="#d6cbb5" opacity=".55"/>
<rect width="330" height="420" rx="18" fill="#fffaf0" stroke="#c8baa4" stroke-width="2"/>
<text x="28" y="48" font-family="Menlo, monospace" font-size="16" fill="#776c5e">spec.md</text>
<line x1="28" y1="62" x2="302" y2="62" stroke="#bfb29e"/>
<text x="28" y="114" font-family="Baskerville, Georgia, serif" font-size="36" fill="#231e1e">File retention</text>
<rect x="28" y="136" width="266" height="12" rx="6" fill="#e6decb"/>
<rect x="28" y="164" width="222" height="32" rx="5" fill="#f0cc55"/>
<text x="34" y="187" font-family="Baskerville, Georgia, serif" font-size="24" fill="#231e1e">Uploads expire in 30d.</text>
<line x1="28" y1="201" x2="250" y2="201" stroke="#be3c29" stroke-width="3" stroke-linecap="round"/>
<rect x="28" y="232" width="274" height="96" rx="10" fill="#f6f1e7" stroke="#c33219" stroke-width="1.8"/>
<text x="44" y="262" font-family="Menlo, monospace" font-size="13" fill="#a03221" letter-spacing="1.2">REVIEW NOTE</text>
<text x="44" y="292" font-family="Baskerville, Georgia, serif" font-size="23" fill="#9f3020" font-style="italic">Clarify: from upload</text>
<text x="44" y="317" font-family="Baskerville, Georgia, serif" font-size="23" fill="#9f3020" font-style="italic">or last edit?</text>
<rect x="28" y="352" width="176" height="38" rx="8" fill="#576dc0"/>
<text x="48" y="376" font-family="PingFang SC, Helvetica Neue, sans-serif" font-size="15" font-weight="600" fill="#fff">复制给 Agent (1)</text>
</g>`);
await writeFile(new URL('social-preview-1280x640.png', brand), rgbPNG(new Resvg(social, { font: { loadSystemFonts: true } }).render()));
const small = svg(440, 280, `<rect width="440" height="280" fill="#f5f0e4"/>
<rect x="0" y="0" width="440" height="8" fill="#c33219"/>
<rect x="26" y="42" width="154" height="154" rx="28" fill="#183823" opacity=".12" transform="translate(0 6)"/>
${owl(26, 42, 154, 28)}
<text x="200" y="96" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="30" font-weight="700" fill="#1c1916">MD Review</text>
<text x="200" y="132" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="16" font-weight="600" fill="#c33219">本地阅读与批注</text>
<rect x="200" y="152" width="198" height="2" fill="#dfd6c5"/>
<text x="200" y="182" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="13" fill="#5b5449">Markdown · HTML 悬浮批注</text>
<text x="200" y="206" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="13" fill="#5b5449">一键复制给 AI Agent</text>
<text x="26" y="246" font-family="Avenir Next, PingFang SC, sans-serif" font-size="12" letter-spacing="1.2" fill="#82796a">100% LOCAL · READ-ONLY · ZERO CLOUD</text>`);
const marquee = svg(1400, 560, `<rect width="1400" height="560" fill="#f5f0e4"/>
<rect x="0" y="0" width="1400" height="12" fill="#c33219"/>
<rect x="64" y="128" width="292" height="292" rx="46" fill="#183823" opacity=".14" transform="translate(0 12)"/>
${owl(64, 128, 292, 46)}
<text x="404" y="216" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="66" font-weight="700" fill="#1c1916">MD Review</text>
<text x="408" y="274" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="29" font-weight="600" fill="#c33219">本地 Markdown &amp; HTML 阅读与批注</text>
<text x="408" y="334" font-family="PingFang SC, Avenir Next, Noto Sans CJK SC, sans-serif" font-size="20" fill="#4f483e">划字写页边批注 · HTML 悬浮点评 · 一键复制给 Agent</text>
<rect x="408" y="370" width="520" height="2" fill="#dfd6c5"/>
<text x="408" y="412" font-family="Avenir Next, PingFang SC, sans-serif" font-size="16" letter-spacing="1.4" fill="#7d7466">OUTLINE · FILE TREE · MERMAID · HTML OVERLAY · 100% LOCAL</text>
<g transform="translate(1078 112)">
<rect x="14" y="14" width="256" height="320" rx="18" fill="#dfd6c5" opacity=".55"/>
<rect width="256" height="320" rx="18" fill="#fffdf9" stroke="#dfd6c5" stroke-width="2"/>
<text x="26" y="54" font-family="Avenir Next, sans-serif" font-size="24" font-weight="700" fill="#c33219"># Review</text>
<rect x="26" y="76" width="202" height="12" rx="6" fill="#ece5d8"/>
<rect x="26" y="102" width="166" height="12" rx="6" fill="#ece5d8"/>
<rect x="26" y="132" width="190" height="28" rx="6" fill="#f7d774" opacity=".65"/>
<line x1="26" y1="164" x2="216" y2="164" stroke="#c33219" stroke-width="3" stroke-linecap="round"/>
<rect x="26" y="186" width="204" height="72" rx="10" fill="#f6f1e7" stroke="#c33219" stroke-width="1.5"/>
<text x="40" y="214" font-family="PingFang SC, sans-serif" font-size="14" font-weight="600" fill="#c33219">待处理批注</text>
<text x="40" y="238" font-family="PingFang SC, sans-serif" font-size="13" fill="#4f483e">补充说明并精简这段文案</text>
<rect x="26" y="274" width="144" height="30" rx="8" fill="#576dc0"/>
<text x="46" y="294" font-family="PingFang SC, sans-serif" font-size="13" font-weight="600" fill="#fff">复制给 Agent (1)</text>
</g>`);
for (const [directory, name, source] of [[store, 'promo-small-440x280', small], [store, 'promo-marquee-1400x560', marquee]]) {
  await writeFile(new URL(`${name}.svg`, directory), source);
  await writeFile(new URL(`${name}.png`, directory), rgbPNG(new Resvg(source, { font: { loadSystemFonts: true } }).render()));
}
await writeFile(new URL('icon-128.png', store), await readFile(new URL('../public/icons/128.png', import.meta.url)));
console.log('Brand assets and Chrome Web Store promotional images generated.');
