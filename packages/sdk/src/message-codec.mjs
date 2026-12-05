import { ComposerError } from './binary.mjs';
import { cleanWesternGlyphs } from './catalog/clean-western-glyphs.mjs';
import { messageCells } from './message-cells.mjs';
import { canWriteMessageProfile } from './message-profile.mjs';

const western = new Map(cleanWesternGlyphs.map((label,index)=>[index+1,label]));
const profiles=['usa-retail'];
const controls=[
  'line-break','end','variable-2','end-page','variable-4','variable-5','variable-6','default-option',
  'end-option','variable-9','variable-a','sprite','variable-c','variable-d','variable-e','variable-f',
];
const controlCode=new Map(controls.map((id,index)=>[id,0xc0+index]));
const reverse = table => new Map(Array.from(table,([code,value])=>[value,code]));
const westernCodes=reverse(western);
const isNamed = value => value.length>1 && value.startsWith(String.fromCharCode(92));
const byte = value => Number.isInteger(value) && value>=0 && value<=255;

export class MessageCodec {
  #glyphs;
  #markers;
  constructor(profile) {
    const extension = typeof profile === 'object' && profile;
    const id = extension ? extension.id : profile;
    if (profiles.includes(id) === Boolean(extension) || typeof id !== 'string' || !id) {
      throw new ComposerError('text.unknownCharset',{profile:id});
    }
    this.profile = id;
    this.#glyphs = new Map(extension?.glyphs);
    this.#markers = new Set(extension?.markers);
    Object.freeze(this);
  }
  static profiles() { return [...profiles]; }
  decode(bytes,messageId,{replaceUnknownGlyphs=false}={}) {
    const tokens=[];
    let text='';
    const push=token => {
      if (text) tokens.push({kind:'text',text});
      text='';
      tokens.push(token);
    };
    for (const cell of messageCells(bytes,this.profile,messageId)) {
      if (cell.kind==='terminator') {
        push({kind:'terminator'});
        continue;
      }
      if (cell.kind==='control') {
        const {opcode,parameter}=cell, id=controls[opcode-0xc0];
        push(id ? {kind:'control',id,parameter} : {kind:'unknown-control',opcode,parameter});
        continue;
      }
      const {code,offset}=cell;
      if (this.#markers.has(code)) {
        push({kind:'name-marker',code});
        continue;
      }
      const display=western.get(code) ?? this.#glyphs.get(code);
      if (display===undefined) {
        if (!replaceUnknownGlyphs) throw new ComposerError('text.unmappedGlyph',{messageId,offset,code});
        push({kind:'unknown-glyph',code});
      } else if (isNamed(display)) {
        push({kind:'named-glyph',id:display,code});
      } else {
        text+=display;
      }
    }
    if (text) tokens.push({kind:'text',text});
    return tokens;
  }
  encode(tokens,messageId) {
    if (!canWriteMessageProfile(this.profile)) throw new ComposerError('text.charsetReadOnly',{messageId,profile:this.profile});
    const bytes=[];
    const write = glyph => {
      const code=westernCodes.get(glyph);
      if (code===undefined) throw new ComposerError('text.unmappedCharacter',{messageId,glyph,profile:this.profile});
      if (code>255) bytes.push(code>>>8);
      bytes.push(code&255);
    };
    for (const token of tokens) {
      switch (token?.kind) {
        case 'text':
          if (typeof token.text!=='string') break;
          for (const character of token.text) {
            if (character==='\n') bytes.push(0xc0,0);
            else write(character);
          }
          continue;
        case 'named-glyph':
          if (typeof token.id!=='string' || !isNamed(token.id) ||
              !westernCodes.has(token.id) || (token.code!==undefined && token.code!==westernCodes.get(token.id))) break;
          write(token.id);
          continue;
        case 'terminator':
          bytes.push(0);
          continue;
        case 'control':
          if (!controlCode.has(token.id) || !byte(token.parameter)) break;
          bytes.push(controlCode.get(token.id),token.parameter);
          continue;
        case 'unknown-control':
          if (!byte(token.opcode) || token.opcode<0xd0 || !byte(token.parameter)) break;
          bytes.push(token.opcode,token.parameter);
          continue;
      }
      throw new ComposerError('text.invalidMessageToken',{messageId,token});
    }
    return Uint8Array.from(bytes);
  }
  encodeRecord({id,tokens,segments,reserved}) {
    const end=tokens.at(-1);
    if (end?.kind!=='terminator' && !(end?.kind==='control' && end.id==='end' && end.parameter===0)) {
      throw new ComposerError('text.missingMessageTerminator',{messageId:id});
    }
    return {id,payload:this.encode(tokens,id),segments,reserved};
  }
}
