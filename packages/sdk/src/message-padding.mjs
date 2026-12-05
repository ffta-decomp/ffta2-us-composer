import { ComposerError } from './binary.mjs';
import { MessageGroup } from './message-group.mjs';

/** Place semantic records in the original fixed block allocation with explicit inter-record bytes. */
export function restoreMessagePadding(original,encoded,padding) {
  const group = new MessageGroup(encoded), output = new Uint8Array(original.length);
  const directory = new DataView(output.buffer);
  directory.setUint16(0,group.count,true);
  let cursor = 2+group.count*10;
  function append(bytes) {
    if (cursor > output.length-bytes.length) throw new ComposerError('text.invalidPaddingExtent');
    output.set(bytes,cursor);
    cursor += bytes.length;
  }
  function appendHex(hex) {
    if (typeof hex !== 'string' || hex.length%2 || hex.length/2 > output.length-cursor || /[^0-9a-f]/iu.test(hex)) {
      throw new ComposerError('text.invalidPaddingExtent');
    }
    append(Uint8Array.from(hex.match(/../gu) ?? [],pair=>parseInt(pair,16)));
  }
  const gaps = padding?.beforeRecord;
  if (!gaps || typeof gaps !== 'object' || Array.isArray(gaps) ||
      Object.keys(gaps).some(key=>! /^(0|[1-9]\d*)$/u.test(key) || Number(key)>=group.count)) {
    throw new ComposerError('text.invalidPaddingRecord');
  }
  for (let i=0;i<group.count;i++) {
    if (Object.hasOwn(gaps,i)) appendHex(gaps[i]);
    const row = group.record(i), header = 2+10*i;
    directory.setUint32(header,row.byteCount,true);
    directory.setUint32(header+4,cursor,true);
    directory.setUint8(header+8,row.segments);
    directory.setUint8(header+9,row.reserved);
    append(row.payload);
  }
  appendHex(padding.tail);
  if (cursor !== output.length) throw new ComposerError('text.invalidPaddingExtent');
  return output;
}
