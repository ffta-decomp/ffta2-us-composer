import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NativeRom, RETAIL_US_REV0 } from '../packages/sdk/src/native-rom.mjs';
import { sha256 } from '../packages/sdk/src/binary.mjs';

const [filename, output, mode] = process.argv.slice(2);
if (!filename || !output || (mode && !['--generate','--check'].includes(mode))) {
  throw new Error('Usage: extract-clean-western-font.mjs CLEAN.nds OUTPUT_DIRECTORY [--generate|--check]');
}
const rom = await NativeRom.open(await readFile(filename), {acceptedIdentities:[RETAIL_US_REV0]});
const paths = ['menu/font/UseMoji_image.bin','menu/font/FontWidthTable.bin'];
const resources = await Promise.all(paths.map(async path => {
  const bytes = rom.readResource(path);
  return { ...rom.resource(path), sha256:await sha256(bytes), bytes };
}));
const [image, widths] = resources.map(({bytes}) => new DataView(bytes.buffer,bytes.byteOffset,bytes.length));
const spec = JSON.parse(await readFile(new URL('./specs/clean-western-font.json',import.meta.url),'utf8'));
if (rom.identity.sha256!==spec.romSha256 || resources[0].sha256!==spec.fontSha256 ||
    resources[1].sha256!==spec.widthsSha256 || spec.expectedGlyphCount!==0xa8) {
  throw new Error('Font identity differs from the raster transcription');
}
const labels=new Map([[1,' ']]);
// ARM 0x0204A9B4 maps ASCII letters. ARM 0x0204A9A8 maps digits 0–9.
for (const character of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') {
  const ascii=character.charCodeAt(0);
  const code=ascii>=97 ? ascii-69 : ascii>=65 ? ascii-63 : ascii-48+0x67;
  labels.set(code,character);
}
for (const [start, labelsInRange] of spec.rasterTranscription) {
  for (const [i,label] of labelsInRange.entries()) {
    const code=start+i;
    if (labels.has(code)) throw new Error(`Duplicate glyph code: ${code}`);
    labels.set(code,label);
  }
}
if (labels.size!==0xa8 || new Set(labels.values()).size!==labels.size) throw new Error('Glyph labels must be complete and distinct');
const marks = [];
const palette = ['#fff','#999','#444','#000'];
const cells = [];
for (let code=1; code<=0xa8; code++) {
  const index=code-1;
  const offset=image.getUint32(2+index*4,true);
  const length=image.getUint8(offset), pad=image.getUint8(offset+1);
  const widthIndex=image.getUint16(offset+2,true);
  const advance=widths.getUint8(2+widthIndex);
  const prefix=pad===255 ? 0 : (pad>>>4)*4;
  const suffix=pad===255 ? 0 : (pad&15)*4;
  if (length<4 || offset+length>image.byteLength || advance>32 ||
      (pad!==255 && prefix+length-4+suffix!==64)) throw new Error(`Malformed glyph: ${code}`);
  const native = resources[0].bytes.slice(offset,offset+length);
  const bitmap = new Uint8Array(64);
  if (pad!==255) bitmap.set(native.subarray(4),prefix);
  const x=(index%12)*68, y=Math.floor(index/12)*81;
  marks.push(`<text x="${x+8}" y="${y+14}" font-size="12" font-family="monospace">${code.toString(16).toUpperCase().padStart(2,'0')}</text>`);
  for (let pixel=0; pixel<256; pixel++) {
    const shade=(bitmap[pixel>>>2]>>>((pixel&3)*2))&3;
    if (shade) marks.push(`<rect x="${x+9+(pixel%16)*3}" y="${y+19+Math.floor(pixel/16)*3}" width="3" height="3" fill="${palette[shade]}"/>`);
  }
  if (!labels.has(code)) throw new Error(`Missing glyph label: ${code}`);
  cells.push({code,index,label:labels.get(code),offset,length,advance,blank:bitmap.every(value=>value===0),
    glyphSha256:await sha256(native),bitmapSha256:await sha256(bitmap)});
}
await mkdir(output,{recursive:true});
await writeFile(join(output,'clean-western-atlas.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" width="816" height="1134" viewBox="0 0 816 1134"><rect width="816" height="1134" fill="#fff"/>${marks.join('')}</svg>\n`);
const consumers = await Promise.all([[0x0204a954,0x70],[0x0204abc8,0x50],[0x020845e8,0xe0],[0x02085318,0xfc]]
  .map(async ([ramAddress,size]) => {
    const region=rom.locateCode({cpu:'arm9',ramAddress,size});
    return {...region,sha256:await sha256(rom.read(region.romOffset,region.size))};
  }));
await writeFile(join(output,'clean-western-font.json'),JSON.stringify({source:rom.identity,
  resources:resources.map(({bytes,...reference})=>reference),consumers,cells},null,2)+'\n');
if (mode) {
  const destination=new URL('../packages/sdk/src/catalog/clean-western-glyphs.mjs',import.meta.url);
  const module='// Generated from the A6FE rev0 font raster and native ASCII byte builders.\n'+
    'export const cleanWesternGlyphs = '+JSON.stringify(cells.map(cell=>cell.label))+';\n';
  if (mode==='--generate') await writeFile(destination,module);
  else if (await readFile(destination,'utf8')!==module) throw new Error('Regenerate clean-western-glyphs.mjs');
}
