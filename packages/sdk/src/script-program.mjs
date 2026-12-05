import { BinaryReader, ComposerError, sha256 } from './binary.mjs';

// Native ScriptVm_Run instruction sizes, checked against all original calc programs.
const minimumSizes = new Map([[-1, 2], ...Array.from({ length: 6 }, (_, i) => [i, 8]),
  ...Array.from({ length: 22 }, (_, i) => [i + 6, 2]), [28, 4], [29, 2], [30, 2],
  [31, 4], [32, 4], [33, 4], [35, 2], [36, 4], [37, 2], [38, 2], [39, 2],
  [40, 2], [41, 2], [42, 2], [43, 2], [44, 2], [45, 2], [46, 2], [47, 2],
  [48, 8], [49, 4], [50, 4], [51, 8], [52, 8]]);
const SIGNED16 = x => x < 0x8000 ? x : x - 0x10000;
const SIGNED32 = x => x < 0x80000000 ? x : x - 0x100000000;

/** Bytecode structure only. User-facing rule names belong to EntityRegistry. */
export class ScriptProgram {
  #reader;
  #functions;
  #instructions = new Map();
  constructor(bytes) {
    if (!(bytes instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
    this.#reader = new BinaryReader(new Uint8Array(bytes));
    const r = this.#reader;
    const count = r.u16(0), globals = r.u16(2), code = r.u32(4), size = r.u32(8), entry = r.u32(12);
    if (size !== r.length || code !== Math.ceil((16 + count * 8) / 16) * 16 || code > size) {
      throw new ComposerError('script.invalidHeader');
    }
    if (r.copy(16 + count * 8, code - 16 - count * 8).some(x => x)) throw new ComposerError('script.nonzeroTablePadding');
    this.header = Object.freeze({ count, globals, code, size, entry });
    this.#functions = Array.from({ length: count }, (_, index) => {
      const at = 16 + index * 8;
      return Object.freeze({ index, id: r.u16(at), offset: r.u16(at + 2) * 16,
        greater: r.u16(at + 4), lesser: r.u16(at + 6) });
    });
    for (let at = code; at < size;) {
      const rawOpcode = r.u8(at), opcode = rawOpcode === 255 ? -1 : rawOpcode;
      let length = r.u8(at + 1), required = minimumSizes.get(opcode);
      const targets = [];
      if (opcode === 34) {
        const cases = SIGNED16(r.u16(at + 2));
        if (cases < 0) throw new ComposerError('script.invalidSwitch');
        length = required = 4 + cases * 8;
        r.require(at, length);
        for (let i = 0; i < cases; i++) targets.push(at + SIGNED32(r.u32(at + 8 + i * 8)));
      } else if (opcode === 53) {
        r.require(at, length);
        const string = r.copy(at + 2, length - 2);
        const terminator = string.indexOf(0);
        if (terminator < 0) throw new ComposerError('script.unterminatedString');
        required = terminator + 3;
      }
      if (required === undefined) throw new ComposerError('script.unknownOpcode', { at, opcode });
      if (length < required) throw new ComposerError('script.invalidInstructionLength', { at });
      r.require(at, length);
      if ([31, 32, 33, 36].includes(opcode)) targets.push(at + SIGNED16(r.u16(at + 2)));
      if (opcode === 48) targets.push(at + SIGNED32(r.u32(at + 4)));
      if (r.copy(at + required, length - required).some(x => x)) throw new ComposerError('script.nonzeroInstructionPadding', { at });
      this.#instructions.set(at, Object.freeze({ offset: at, opcode, length, required,
        targets: Object.freeze(targets), nativeId: opcode === 49 ? r.u16(at + 2) : null }));
      at += length;
    }
    for (const f of this.#functions) {
      if (!this.#instructions.has(f.offset)) throw new ComposerError('script.invalidFunctionOffset', { id: f.id });
    }
    for (const instruction of this.#instructions.values()) {
      for (const target of instruction.targets) if (!this.#instructions.has(target)) {
        throw new ComposerError('script.invalidBranchTarget', { offset: instruction.offset, target });
      }
    }
  }
  functions() { return this.#functions.map(x => ({ ...x })); }
  instructions() { return [...this.#instructions.values()].map(x => ({ ...x, targets: [...x.targets] })); }
  #lookup(id) {
    let index = 0;
    const path = [], seen = new Set();
    while (index !== 65535 && this.#functions.length) {
      if (seen.has(index) || !this.#functions[index]) throw new ComposerError('script.invalidFunctionTree', { index });
      seen.add(index);
      const f = this.#functions[index]; path.push(index);
      if (id === f.id) return { f, path };
      index = id > f.id ? f.greater : f.lesser;
    }
    return { f:null, path };
  }
  async missingFingerprint(id) {
    const { f, path } = this.#lookup(id);
    if (f) throw new ComposerError('script.entryNowPresent', { id });
    // Record the path the native lookup followed through its terminal missing child.
    const bytes = new Uint8Array(8 + path.length * 12);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, id, true);
    view.setUint32(4, path.length, true);
    for (const [i,index] of path.entries()) {
      const at = 8 + i*12;
      view.setUint32(at,index,true);
      bytes.set(this.#reader.copy(16 + index*8,8),at+4);
    }
    return sha256(bytes);
  }
  async fingerprint(id) {
    const { f, path } = this.#lookup(id);
    if (!f) throw new ComposerError('script.functionNotFound', { id });
    const seen = new Set(), pending = [f.offset];
    while (pending.length) {
      const offset = pending.pop();
      if (seen.has(offset)) continue;
      const instruction = this.#instructions.get(offset);
      if (!instruction) throw new ComposerError('script.fallthroughOutsideProgram', { offset });
      seen.add(offset);
      pending.push(...instruction.targets);
      if (instruction.opcode !== 45 && instruction.opcode !== 33) pending.push(offset + instruction.length);
    }
    const offsets = [...seen].sort((a, b) => a - b);
    const length = 8 + path.length * 12 + offsets.reduce((n, at) => n + 8 + this.#instructions.get(at).length, 0);
    const bytes = new Uint8Array(length), view = new DataView(bytes.buffer);
    let cursor = 0;
    const word = value => { view.setUint32(cursor, value, true); cursor += 4; };
    word(1); word(path.length);
    for (const index of path) {
      word(index); bytes.set(this.#reader.copy(16 + index * 8, 8), cursor); cursor += 8;
    }
    for (const at of offsets) {
      const instruction = this.#instructions.get(at);
      word(at); word(instruction.length);
      bytes.set(this.#reader.copy(at, instruction.length), cursor); cursor += instruction.length;
    }
    return Object.freeze({ id, sha256: await sha256(bytes), instructionCount: seen.size,
      nativeIds: Object.freeze([...new Set(offsets.map(at => this.#instructions.get(at).nativeId).filter(x => x !== null))].sort((a, b) => a - b)) });
  }
}
