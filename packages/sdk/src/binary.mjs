/** Binary reading primitives for the native ROM containers. */
export class ComposerError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.name = 'ComposerError';
    this.code = code;
    this.details = details;
  }
}

export class BinaryReader {
  #bytes;
  #view;
  constructor(bytes) {
    if (!(bytes instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
    this.#bytes = bytes;
    this.#view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  get length() { return this.#bytes.length; }
  require(offset, length) {
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) ||
        offset < 0 || length < 0 || offset > this.length - length) {
      throw new ComposerError('binary.outOfBounds', { offset, length, size: this.length });
    }
  }
  u8(offset) { this.require(offset, 1); return this.#view.getUint8(offset); }
  u16(offset) { this.require(offset, 2); return this.#view.getUint16(offset, true); }
  u32(offset) { this.require(offset, 4); return this.#view.getUint32(offset, true); }
  copy(offset, length) { this.require(offset, length); return new Uint8Array(this.#bytes.subarray(offset, offset + length)); }
  ascii(offset, length) {
    return String.fromCharCode(...this.copy(offset, length));
  }
  verifyCandidate(candidate, expectedChanges) {
    if (!(candidate instanceof Uint8Array) || candidate.length !== this.length) {
      throw new ComposerError('export.unexpectedSize');
    }
    let changedBytes = 0;
    for (let at = 0; at < this.length; at++) {
      if (candidate[at] === this.#bytes[at]) continue;
      if (!expectedChanges.has(at) || expectedChanges.get(at) !== candidate[at]) {
        throw new ComposerError('export.undeclaredByteChange', { offset: at });
      }
      changedBytes++;
    }
    for (const [offset, value] of expectedChanges) {
      this.require(offset, 1);
      if (candidate[offset] !== value) throw new ComposerError('export.expectedByteMissing', { offset });
    }
    return Object.freeze({ changedBytes, unchangedBytes: this.length - changedBytes });
  }
}

export async function sha256(bytes) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new ComposerError('runtime.sha256Unavailable');
  const hash = new Uint8Array(await subtle.digest('SHA-256', bytes));
  return Array.from(hash, x => x.toString(16).padStart(2, '0')).join('');
}

export function nativePathHash(path) {
  let value = 0;
  for (const character of path) {
    const code = character.charCodeAt(0);
    if (code > 127) throw new ComposerError('archive.nonAsciiPath', { path });
    value = (Math.imul(value, 37) + code) >>> 0;
  }
  return value & 1023;
}
