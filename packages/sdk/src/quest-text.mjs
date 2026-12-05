import { BinaryReader, ComposerError } from './binary.mjs';

export const questIndex = 'system/rom/JH_questtext_rom_0.idx';
export const questPayload = 'system/rom/JH_questtext_0.pak';
export const questPattern = /^questtext:0:(0|[1-9]\d*):0$/u;

export function readQuestRecord(bytes) {
  const data = new BinaryReader(bytes);
  if (data.u16(0) !== 0 || data.u16(2) !== 1 || data.u32(8) !== 12) {
    throw new ComposerError('text.invalidQuestHeader');
  }
  const size = data.u32(4);
  return {payload:data.copy(14,size), segments:data.u8(12), reserved:data.u8(13)};
}

export function questBlock(blocks,index) {
  const block = blocks[index];
  if (!Number.isSafeInteger(index) || !block || block.flags || block.size < 14) {
    throw new ComposerError('text.invalidQuestIndex',{index});
  }
  return block;
}

export function rebuildQuestText(rom,edits) {
  const blocks = rom.indexedBlocks(questIndex,questPayload);
  const bytes = rom.readResource(questPayload);
  const seen = new Set();
  for (const edit of edits) {
    const match = questPattern.exec(edit.id);
    if (!match || seen.has(edit.id)) throw new ComposerError('text.invalidQuestEdit',{id:edit.id});
    seen.add(edit.id);
    const block = questBlock(blocks,Number(match[1]));
    const data = bytes.subarray(block.relativeOffset,block.relativeOffset + block.size);
    const original = readQuestRecord(data);
    const end = 14 + edit.payload.length;
    if (end > data.length || (end > 14 + original.payload.length &&
        data.subarray(14 + original.payload.length,end).some(value => value !== 0))) {
      throw new ComposerError('text.questBlockCapacityExceeded',{id:edit.id,required:end,available:data.length});
    }
    if (edit.segments !== original.segments || edit.reserved !== original.reserved) {
      throw new ComposerError('text.messageStructureMismatch',{id:edit.id});
    }
    new DataView(data.buffer,data.byteOffset,data.byteLength).setUint32(4,edit.payload.length,true);
    data.fill(0,14,14 + original.payload.length);
    data.set(edit.payload,14);
  }
  return bytes;
}
