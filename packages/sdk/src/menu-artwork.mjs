import { ComposerError, sha256 } from './binary.mjs';

export const menuArtworkPath = 'menu/nc_rom/us/nc.pak';
const indexPath = 'menu/nc_rom/us/nc_rom.idx';
const types = new Map([[61,'map'],[62,'map'],[63,'map'],[64,'pixel'],[65,'color'],[66,'pixel'],[67,'map'],[68,'map'],[69,'color']]);

const consumers = [
  {symbol:'MenuGraphics_BeginResourceLoad', blocks:[61,62,63,64,65,66,67,68,69], overlayId:null, ramAddress:0x02101bc0, size:148, digest:'8f30e78eb3c40d156e1ea50c1b5acaf72a684fff6dc4d3bcbe544a005ee1bfd4'},
  {symbol:'MenuGraphics_FinishCharacterLoad', blocks:[64,66], overlayId:null, ramAddress:0x02101f58, size:276, digest:'e6ee8bc26ca7ab334dde858c5b29325be4119ee4589bb56ade95ec6cfbc184ac'},
  {symbol:'MenuGraphics_FinishResourceLoad', blocks:[65,69], overlayId:null, ramAddress:0x02101c54, size:200, digest:'12cfc9a561554572286188bf6e24dab7cb789ee7a4aa06168c2def4da78bb2ef'},
  {symbol:'MenuGraphics_FinishTilemapLoad', blocks:[61,62,63,67,68], overlayId:null, ramAddress:0x021022bc, size:296, digest:'0c235df907990df07c95dc2777e640edb76932d139d684f4053cf32db2834a2a'},
  {symbol:'ItemInfo_LoadViewGraphics', blocks:[61,62,63,64], overlayId:null, ramAddress:0x0210e4cc, size:1140, digest:'4675dc40c72b855f4394595e4797f27f34bff2a8bab24ea02f4d6a570d4232c5'},
  {symbol:'ItemInfo_BeginSharedGraphicsLoad', blocks:[64], overlayId:null, ramAddress:0x02111804, size:144, digest:'dceabf0d1cbe2243cb4737e99860787caf904600dbd58e9f2c76cbbc45220d7f'},
  {symbol:'ItemInfo_RunUnitTypeEquipmentPermissionViewTask', blocks:[65,66,67,68], overlayId:null, ramAddress:0x021125e4, size:672, digest:'ff824d50d9c590e9ae33bfd7ecf65c122d03e069fdf2fe7fcc4361ca5ebf49f1'},
  {symbol:'Shop_RunSubDisplayPreviewTask', blocks:[69], overlayId:8, ramAddress:0x021389e8, size:636, digest:'2b013f40341c7ed39e06d5d12ebde886158f99336e3678c0ca8ba94491ededce'},
];

function integer(value,max) {
  if (!Number.isSafeInteger(value) || value < 0 || value > max) throw new ComposerError('menu.valueOutsideRange',{value,max});
  return value;
}

function encode(kind,value) {
  if (kind === 'pixel') return integer(value,15);
  if (kind === 'color') return integer(value.red,31) | integer(value.green,31)<<5 | integer(value.blue,31)<<10 | integer(value.bit15,1)<<15;
  if (typeof value.flipX !== 'boolean' || typeof value.flipY !== 'boolean') throw new ComposerError('menu.invalidFlip');
  return integer(value.tile,1023) | Number(value.flipX)<<10 | Number(value.flipY)<<11 | integer(value.bank,15)<<12;
}

function locate(block,edit) {
  const {kind} = edit;
  if (kind !== types.get(edit.block) || !block || block.flags) throw new ComposerError('menu.unknownResource');
  if (kind === 'pixel') {
    const {tile,x,y} = edit;
    const byte = 16 + 32*integer(tile,1023) + 4*integer(y,7) + (integer(x,7)>>>1);
    return {byte,shift:(x%2)*4};
  }
  const byte = kind === 'color' ? 12 + 2*integer(edit.index,255) : 16 + 2*(32*integer(edit.y,31)+integer(edit.x,31));
  return {byte,shift:0};
}

function checkBlock(rom,block,kind) {
  const words = kind === 'color' ? (block.id===65 ? [16,16,512] : [256,1,512]) :
    [32,32,4,kind === 'pixel' ? 32768 : 2048];
  const size = 4*words.length;
  if (block.size < size+words.at(-1)) throw new ComposerError('menu.invalidHeader',{block:block.id});
  const data = rom.read(block.offset,size);
  const view = new DataView(data.buffer,data.byteOffset,data.length);
  if (words.some((word,i) => view.getUint32(i*4,true) !== word)) throw new ComposerError('menu.invalidHeader',{block:block.id});
}

export async function prepareMenuArtwork(rom,project,allowed) {
  if (project?.schema !== 'ffta2-us-composer.menu-project/1' || project.source !== rom.identity.sha256 ||
      !Array.isArray(project.edits)) throw new ComposerError('menu.invalidProject');
  const editedBlocks = new Set(project.edits.map(edit => edit.block));
  for (const binding of consumers) {
    if (!binding.blocks.some(id => editedBlocks.has(id))) continue;
    const location = rom.locateCode({cpu:'arm9',...binding});
    if (await sha256(rom.read(location.romOffset,location.size)) !== binding.digest) {
      throw new ComposerError('menu.modifiedConsumer',{symbol:binding.symbol,overlayId:binding.overlayId});
    }
  }
  const blocks = rom.indexedBlocks(indexPath,menuArtworkPath);
  const region = rom.resource(menuArtworkPath);
  if (rom.protectedRanges().some(r => r.offset < region.offset+region.size && region.offset < r.offset+r.size) ||
      [...allowed.keys()].some(offset => offset>=region.offset && offset<region.offset+region.size)) {
    throw new ComposerError('menu.overlappingResource');
  }
  const bytes = rom.readResource(menuArtworkPath), seen = new Set(), checked = new Set();
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for (const edit of project.edits) {
    const block = blocks[edit.block], kind = types.get(edit.block);
    if (!kind || !block || block.flags) throw new ComposerError('menu.unknownResource',{block:edit.block});
    if (!checked.has(edit.block)) {
      checkBlock(rom,block,kind);
      checked.add(edit.block);
    }
    const {byte,shift} = locate(block,edit), at = block.relativeOffset+byte;
    const key = at*2 + (shift>>>2);
    if (seen.has(key)) throw new ComposerError('menu.duplicateCell',{block:edit.block});
    seen.add(key);
    const previous = kind === 'pixel' ? (bytes[at]>>>shift)&15 : view.getUint16(at,true);
    if (encode(kind,edit.before) !== previous) throw new ComposerError('menu.originalValueMismatch',{block:edit.block});
    const value = encode(kind,edit.after);
    if (kind === 'pixel') bytes[at] = (bytes[at] & ~(15<<shift)) | value<<shift;
    else view.setUint16(at,value,true);
    allowed.set(region.offset+at,bytes[at]);
    if (kind !== 'pixel') allowed.set(region.offset+at+1,bytes[at+1]);
  }
  return {...region,bytes};
}
