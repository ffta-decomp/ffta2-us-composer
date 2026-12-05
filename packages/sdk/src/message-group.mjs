import { BinaryReader, ComposerError } from './binary.mjs';

/** Bounded records in a decompressed JD_message group. Keep payloads and line metadata lossless. */
export class MessageGroup {
  #data;
  #count;
  constructor(bytes) {
    this.#data = new BinaryReader(new Uint8Array(bytes));
    this.#count = this.#data.u16(0);
    this.#data.require(2,10*this.#count);
  }
  get count() { return this.#count; }
  record(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.#count) {
      throw new ComposerError('text.messageOutsideGroup',{index,count:this.#count});
    }
    const header = 2 + index*10;
    const byteCount = this.#data.u32(header);
    const offset = this.#data.u32(header+4);
    if (offset < 2+this.#count*10) throw new ComposerError('text.messageInsideDirectory',{index,offset});
    return {index,offset,byteCount,segments:this.#data.u8(header+8),reserved:this.#data.u8(header+9),
      payload:this.#data.copy(offset,byteCount)};
  }
  isCanonicallyPacked(alignment = 32) {
    let end = 2+10*this.count;
    for (let i=0;i<this.count;i++) {
      const row = this.record(i);
      if (row.offset!==end) return false;
      end += row.byteCount;
    }
    return Math.ceil(end/alignment)*alignment===this.#data.length &&
      this.#data.copy(end,this.#data.length-end).every(byte=>byte===0);
  }
  /** Serialize encoded records; the text codec owns control tokens and display units. */
  rebuild(edits,alignment = 32) {
    const replacements = new Map();
    for (const edit of edits) {
      const before = this.record(edit.index);
      if (replacements.has(edit.index)) throw new ComposerError('text.duplicateMessageEdit',{index:edit.index});
      if (!(edit.payload instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
      // EventMessage_ReadRecord loads the directory length as a halfword for the text renderer.
      if (edit.payload.length>0xffff) throw new ComposerError('text.messageTooLong',{index:edit.index,length:edit.payload.length});
      const segments = edit.segments === undefined ? before.segments : edit.segments;
      const reserved = edit.reserved === undefined ? before.reserved : edit.reserved;
      for (const value of [segments,reserved]) {
        if (!Number.isInteger(value) || value<0 || value>255) throw new ComposerError('text.invalidDirectoryByte',{index:edit.index});
      }
      replacements.set(edit.index,{...before,segments,reserved,payload:new Uint8Array(edit.payload)});
    }
    const rows = Array.from({length:this.count},(_,i)=>this.record(i));
    const changed = rows.filter(row=>{
      const next = replacements.get(row.index);
      return next && (next.segments!==row.segments || next.reserved!==row.reserved ||
        next.payload.length!==row.byteCount || next.payload.some((byte,i)=>byte!==row.payload[i]));
    });
    if (!changed.length) return this.#data.copy(0,this.#data.length);

    // Retail packs records without gaps and pads each group to 32 bytes. Translated
    // groups can contain aliased offsets, out-of-order records and opaque old text.
    const headerSize = 2+10*this.count;
    const packed = this.isCanonicallyPacked(alignment);
    let cursor = packed ? headerSize : this.#data.length;
    const writes = [];
    for (const old of packed ? rows : changed) {
      const row = replacements.get(old.index) ?? old;
      const samePayload = !packed && row.byteCount===row.payload.length && row.payload.every((v,i)=>v===old.payload[i]);
      const privateRange = alignment === 4 && !packed && !samePayload && row.payload.length <= old.byteCount &&
        rows.every(other => other.index === old.index || other.offset + other.byteCount <= old.offset ||
          other.offset >= old.offset + old.byteCount);
      const offset = samePayload || privateRange ? old.offset : cursor;
      writes.push({row,offset,writePayload:!samePayload});
      if (!samePayload && !privateRange) cursor += row.payload.length;
    }
    const size = Math.ceil(cursor/alignment)*alignment;
    if (size>0xffffffff) throw new ComposerError('text.messageGroupTooLarge',{size});
    const output = new Uint8Array(size);
    output.set(this.#data.copy(0,packed ? headerSize : this.#data.length));
    const directory = new DataView(output.buffer);
    for (const {row,offset,writePayload} of writes) {
      const header = 2+10*row.index;
      directory.setUint32(header,row.payload.length,true);
      directory.setUint32(header+4,offset,true);
      directory.setUint8(header+8,row.segments);
      directory.setUint8(header+9,row.reserved);
      if (writePayload) output.set(row.payload,offset);
    }
    return output;
  }

}
