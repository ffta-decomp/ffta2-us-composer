import { ComposerError } from './binary.mjs';

/** Retail 0x0204A954 and 0x0204ABC8 take two bytes only for control leads. */
export function* messageCells(bytes, profile, messageId) {
  if (!(bytes instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
  for (let offset=0; offset<bytes.length;) {
    const start=offset;
    const first=bytes[offset++];
    if (first===0) {
      yield {kind:'terminator',offset:start};
    } else if (first>=0xc0 || (profile!=='usa-retail' && first>=0xa9)) {
      if (offset===bytes.length) throw new ComposerError('text.truncatedCell',{messageId,offset:start});
      const second=bytes[offset++];
      if (first>=0xc0) yield {kind:'control',opcode:first,parameter:second,offset:start};
      else yield {kind:'glyph',code:(first<<8)|second,offset:start};
    } else {
      yield {kind:'glyph',code:first,offset:start};
    }
  }
}
