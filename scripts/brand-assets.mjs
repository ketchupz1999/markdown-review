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
const banner = await readFile(new URL('banner.svg', brand), 'utf8');
await writeFile(new URL('banner.png', brand), new Resvg(banner, { font: { loadSystemFonts: true } }).render().asPng());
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
