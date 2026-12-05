import { BinaryReader, ComposerError } from './binary.mjs';
import { messageCells } from './message-cells.mjs';

/** Metrics of the active UseMoji font on the retail and 0.6.1 single-font baselines. */
export class MessageFont {
  #image;
  #widths;
  #limit;
  #profile;
  #cache = new Map();
  constructor(rom,profile) {
    this.#profile=profile;
    this.#image = new BinaryReader(rom.readResource('menu/font/UseMoji_image.bin'));
    this.#widths = new BinaryReader(rom.readResource('menu/font/FontWidthTable.bin'));
    this.#limit = profile==='chinese-two-byte' ? 3118 : this.#image.u16(0);
  }
  glyph(index,messageId) {
    if (index<0 || index>=this.#limit) throw new ComposerError('text.unverifiedFontSlot',{messageId,index});
    if (this.#cache.has(index)) return this.#cache.get(index);
    const at = this.#image.u32(2+index*4);
    const length = this.#image.u8(at), pad = this.#image.u8(at+1);
    const advance = this.#widths.u8(2+this.#image.u16(at+2));
    this.#image.require(at,length);
    if (length<4 || advance>32 || (pad!==255 && (pad>>>4)*4+length-4+(pad&15)*4!==64)) {
      throw new ComposerError('text.invalidFontGlyph',{messageId,index});
    }
    let left=16, right=0;
    if (pad!==255) {
      for (let i=0;i<length-4;i++) {
        const packed=this.#image.u8(at+4+i);
        for (let j=0;j<4;j++) {
          if ((packed>>>(j*2))&3) {
            const x=(i%4)*4+j;
            left=Math.min(left,x);
            right=Math.max(right,x+1);
          }
        }
      }
    }
    const metrics=Object.freeze({advance,left:right?left:null,right:right||null});
    this.#cache.set(index,metrics);
    return metrics;
  }
  measure(bytes,messageId) {
    const lines=[];
    const newLine = ()=>({advance:0,inkRight:0,unresolved:[]});
    let line=newLine();
    for (const cell of messageCells(bytes,this.#profile,messageId)) {
      if (cell.kind==='terminator') break;
      if (cell.kind==='control') {
        const {opcode,parameter,offset}=cell;
        if ([0xc0,0xc1,0xc3,0xc8].includes(opcode)) {
          if (parameter!==0) line.unresolved.push({offset,opcode,parameter});
          lines.push(line);
          line=newLine();
        } else if (!((opcode===0xc2 || opcode===0xc9) && parameter===0) &&
                   !(opcode===0xc6 && parameter===255) && opcode!==0xc7 && !(opcode===0xce && parameter<4)) {
          line.unresolved.push({offset,opcode,parameter});
        }
        continue;
      }
      const index=cell.code<256 ? cell.code-1 : cell.code-0xa858;
      const glyph=this.glyph(index,messageId);
      if (glyph.right!==null) line.inkRight=Math.max(line.inkRight,line.advance+glyph.right);
      line.advance+=glyph.advance;
    }
    lines.push(line);
    return lines;
  }
}
