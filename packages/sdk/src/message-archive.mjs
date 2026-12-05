import { restoreMessagePadding } from './message-padding.mjs';
import { questPayload, questPattern, rebuildQuestText } from './quest-text.mjs';
import { ComposerError, sha256 } from './binary.mjs';
import { NativeRom } from './native-rom.mjs';
import { MessageGroup } from './message-group.mjs';

import { messageArchives } from './message-paths.mjs';

/** Repack already-encoded language-0 message records using their stable IDs. */
export function rebuildMessageArchive(rom, edits, {retainCapacity=false, family='message', padding} = {}) {
  const [indexPath,payloadPath] = messageArchives[family];
  const alignment = family === 'event' ? 4 : 32;
  const index = rom.readResource(indexPath);
  const directory = new DataView(index.buffer,index.byteOffset,index.byteLength);
  const blocks = rom.indexedBlocks(indexPath,payloadPath);
  const payload = rom.readResource(payloadPath);
  const terminal = blocks.length-1;
  if (!terminal || blocks[0].relativeOffset!==0 || blocks[terminal].relativeOffset!==payload.length) {
    throw new ComposerError('text.invalidMessageArchiveBounds');
  }
  const byGroup = new Map();
  for (const edit of edits) {
    const match = /^(message|event):0:(0|[1-9]\d*):(0|[1-9]\d*)$/.exec(edit.id);
    if (!match || match[1] !== family) throw new ComposerError('text.invalidMessageId',{id:edit.id});
    const group = Number(match[2]), record = Number(match[3]);
    if (group>=terminal || !blocks[group].size || blocks[group].flags) {
      throw new ComposerError('text.unavailableMessageGroup',{block:group});
    }
    if (!byGroup.has(group)) byGroup.set(group,[]);
    byGroup.get(group).push({...edit,index:record});
  }

  if (padding && (family !== 'message' || padding.schema !== 'ffta2-us-composer.message-padding/1' ||
      padding.source !== rom.identity.sha256 || !padding.groups ||
      Object.keys(padding.groups).length !== byGroup.size ||
      [...byGroup.keys()].some(id => !Object.hasOwn(padding.groups,id)))) throw new ComposerError('text.invalidPaddingProject');
  const parts = [];
  let cursor = 0;
  for (const block of blocks) {
    // FileEntry_OpenPacked derives stored lengths from consecutive offsets.
    const header = 4+6*block.id;
    const originalTag = directory.getUint32(header,true);
    if (cursor%4 || cursor/4>0xffffff) throw new ComposerError('text.messageArchiveTooLarge',{offset:cursor});
    let tag = (originalTag & ~0x7fffff8) | ((cursor/4)<<3);
    const original = payload.subarray(block.relativeOffset,block.relativeOffset+block.size);
    let bytes = original;
    if (byGroup.has(block.id)) {
      const group = new MessageGroup(original);
      bytes = group.rebuild(byGroup.get(block.id),alignment);
      if (padding) {
        bytes = restoreMessagePadding(original,bytes,padding.groups[block.id]);
      } else if (bytes.length!==original.length || bytes.some((v,i)=>v!==original[i])) {
        const rebuilt = new MessageGroup(bytes);
        // Include inherited opaque data when the edited source uses append-style packing.
        let last = 2+10*rebuilt.count;
        for (let i=0;i<rebuilt.count;i++) {
          const row = rebuilt.record(i);
          last = Math.max(last,row.offset+row.byteCount);
        }
        const oldWords = (directory.getUint16(header+4,true)<<5)+(originalTag>>>27);
        const compactSource = group.isCanonicallyPacked(alignment);
        const words = Math.ceil((compactSource ? last : Math.max(oldWords*4,last))/4);
        if (words>0x1fffff) throw new ComposerError('text.messageGroupTooLarge',{group:block.id});
        tag = (tag & 0x7ffffff) | ((words & 31)<<27);
        directory.setUint16(header+4,Math.floor(words/32),true);
      }
    }
    directory.setUint32(header,tag,true);
    parts.push(bytes);
    cursor += bytes.length;
  }
  if (retainCapacity && cursor>payload.length) {
    throw new ComposerError('text.messageArchiveCapacityExceeded',{required:cursor,available:payload.length});
  }
  if (retainCapacity && cursor<payload.length) {
    // Extend the last populated block's outer padding. Keep all subsequent empty
    // blocks empty, including the final boundary used by FileEntry_OpenPacked.
    const last = parts.findLastIndex(bytes=>bytes.length);
    for (let id=last+1;id<blocks.length;id++) {
      const at = 4+6*id;
      const tag = directory.getUint32(at,true);
      directory.setUint32(at,(tag & ~0x7fffff8) | ((payload.length/4)<<3),true);
    }
  }
  const packed = new Uint8Array(retainCapacity ? payload.length : cursor);
  let start = 0;
  for (const bytes of parts) {
    packed.set(bytes,start);
    start += bytes.length;
  }
  return {index,payload:packed,indexPath,payloadPath};
}

export function prepareMessagePatches(rom, edits, allowed, padding) {
  const quests = edits.filter(edit => questPattern.test(edit.id));
  const grouped = edits.filter(edit => !questPattern.test(edit.id));
  const resources = [];
  for (const family of ['message','event']) {
    const messages = grouped.filter(edit => edit.id.startsWith(family + ':'));
    if (!messages.length && (edits.length || family !== 'message')) continue;
    const result = rebuildMessageArchive(rom,messages,{retainCapacity:true,family,padding:family === 'message' ? padding : undefined});
    resources.push([result.indexPath,result.index],[result.payloadPath,result.payload]);
  }
  if (grouped.some(edit => !/^(message|event):/u.test(edit.id))) throw new ComposerError('text.invalidMessageId');
  if (quests.length) resources.push([questPayload,rebuildQuestText(rom,quests)]);
  const regions = resources.map(([path,bytes])=>({
    ...rom.resource(path),bytes,
  }));
  const protectedRanges = rom.protectedRanges();
  for (const offset of allowed.keys()) {
    if (regions.some(r=>offset>=r.offset && offset<r.offset+r.size)) throw new ComposerError('export.overlappingMessageResource',{offset});
  }
  for (const region of regions) {
    if (region.size!==region.bytes.length || protectedRanges.some(({offset,size})=>
      region.offset<offset+size && offset<region.offset+region.size)) throw new ComposerError('text.invalidResourcePlacement');
    const before = rom.read(region.offset,region.size);
    for (let i=0;i<region.size;i++) if (before[i]!==region.bytes[i]) allowed.set(region.offset+i,region.bytes[i]);
  }
  return regions;
}

export function verifyMessageResources(reread,regions) {
  for (const region of regions) {
    const actual = reread.readResource(region.path);
    if (actual.length!==region.size || actual.some((v,i)=>v!==region.bytes[i])) throw new ComposerError('text.archiveReadbackMismatch',{path:region.path});
  }
}

/** Export an independent ROM candidate when the rebuilt pack fits its source allocation. */
export async function exportMessageCandidate(rom, edits) {
  const allowed = new Map();
  const regions = prepareMessagePatches(rom,edits,allowed);
  const bytes = rom.read(0,rom.size);
  for (const region of regions) bytes.set(region.bytes,region.offset);
  const byteCheck = rom.verifyCandidate(bytes,allowed);
  const digest = await sha256(bytes);
  const identity = {...rom.identity,id:'composed.'+digest,sha256:digest};
  const reread = await NativeRom.open(bytes,{acceptedIdentities:[identity]});
  verifyMessageResources(reread,regions);
  return {bytes,identity,receipt:{source:rom.identity,target:identity,byteCheck,resources:regions.map(r=>r.path)}};
}
