import { messageArchives } from './message-paths.mjs';
import { MessageGroup } from './message-group.mjs';
import { identifyMessageCharset } from './message-profile.mjs';
import { BinaryReader, ComposerError, nativePathHash, sha256 } from './binary.mjs';

export const RETAIL_US_REV0 = Object.freeze({
  id: 'ffta2.usa.rev0', gameCode: 'A6FE', revision: 0, size: 134217728,
  sha256: '3b5d469aae5d351de31a89cf2bf592c98cb5b68cb4efc30b34426a119fee2372',
  executableStorage: Object.freeze({ arm9: 'uncompressed', arm7: 'uncompressed' }),
});
const OPEN_TOKEN = Symbol('authenticated-rom-open');

function overlaps(a, b) {
  return a.size > 0 && b.size > 0 && a.offset < b.offset + b.size && b.offset < a.offset + a.size;
}

/** Immutable input ownership. Returns copies rather than writable ROM views. */
export class NativeRom {
  #reader;
  #files;
  #pcIndex;
  #pcBin;
  #identity;
  #messageProfileExtension;
  #messageProfileMatcher;
  #protectedRanges;
  static async open(bytes, { acceptedIdentities = [RETAIL_US_REV0], messageProfiles = [] } = {}) {
    if (!(bytes instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
    const owned = new Uint8Array(bytes);
    const hash = await sha256(owned);
    const identity = acceptedIdentities.find(x => x.sha256 === hash && x.size === owned.length);
    if (!identity) throw new ComposerError('rom.unregisteredIdentity', { sha256: hash, size: owned.length });
    return this.#prepare(owned, identity, messageProfiles);
  }
  static async openCompatible(bytes, { messageProfiles = [] } = {}) {
    if (!(bytes instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
    const owned = new Uint8Array(bytes), {gameCode, revision, executableStorage} = RETAIL_US_REV0;
    return this.#prepare(owned, {id:'ffta2.usa.rev0', gameCode, revision, executableStorage, size:owned.length}, messageProfiles);
  }
  static async #prepare(owned, identity, messageProfiles) {
    const rom = new NativeRom(owned, identity, OPEN_TOKEN);
    const [hash, textProfile] = await Promise.all([
      identity.sha256 ?? sha256(owned),
      identifyMessageCharset(rom, messageProfiles),
    ]);
    rom.#identity.sha256 = hash;
    rom.#identity.textProfile = textProfile;
    const extension = messageProfiles.find(profile => profile.id === textProfile);
    if (extension) {
      const { matchesRom, ...data } = extension;
      rom.#messageProfileExtension = structuredClone(data);
      rom.#messageProfileMatcher = matchesRom;
    }
    return rom;
  }
  constructor(owned, identity, token) {
    if (token !== OPEN_TOKEN) throw new ComposerError('rom.useAuthenticatedOpen');
    this.#reader = new BinaryReader(owned);
    this.#identity = structuredClone(identity);
    this.#reader.require(0, 0x200);
    if (this.#reader.ascii(12, 4) !== identity.gameCode || this.#reader.u8(0x1e) !== identity.revision) {
      throw new ComposerError('rom.headerIdentityMismatch');
    }
    this.#files = this.#parseFiles();
    this.#pcIndex = this.file('master/pc.idx');
    this.#pcBin = this.file('master/pc.bin');
    this.#protectedRanges = this.#readProtectedRanges();
    if (overlaps(this.#pcIndex, this.#pcBin) || [this.#pcIndex, this.#pcBin].some(archive =>
      !archive.size || this.#protectedRanges.some(region => overlaps(archive, region)))) {
      throw new ComposerError('archive.invalidContainerPlacement');
    }
  }
  get identity() { return structuredClone(this.#identity); }
  get messageProfileExtension() {
    if (!this.#messageProfileExtension) return undefined;
    const profile = structuredClone(this.#messageProfileExtension);
    if (this.#messageProfileMatcher) profile.matchesRom = this.#messageProfileMatcher;
    return profile;
  }
  get size() { return this.#reader.length; }
  #parseFiles() {
    const r = this.#reader;
    const fnt = r.u32(0x40), fntSize = r.u32(0x44), fat = r.u32(0x48), fatSize = r.u32(0x4c);
    r.require(fnt, fntSize); r.require(fat, fatSize);
    if (fatSize % 8 || fntSize < 8) throw new ComposerError('nds.invalidFileTables');
    const count = r.u16(fnt + 6);
    if (!count || count * 8 > fntSize) throw new ComposerError('nds.invalidDirectoryCount');
    const files = new Map(), visited = new Set();
    const walk = (id, prefix) => {
      if (visited.has(id) || id < 0 || id >= count) throw new ComposerError('nds.invalidDirectoryGraph', { id });
      visited.add(id);
      let position = fnt + r.u32(fnt + id * 8), fileId = r.u16(fnt + id * 8 + 4);
      if (position < fnt + count * 8) throw new ComposerError('nds.invalidDirectoryOffset', { id });
      for (;;) {
        if (position >= fnt + fntSize) throw new ComposerError('nds.truncatedDirectory');
        const tag = r.u8(position++);
        if (!tag) break;
        const length = tag & 127;
        if (!length || position + length > fnt + fntSize) throw new ComposerError('nds.invalidFilename');
        const name = r.ascii(position, length); position += length;
        if (name.includes('/') || name === '.' || name === '..') throw new ComposerError('nds.invalidFilename');
        const path = prefix + name;
        if (tag & 128) {
          if (position + 2 > fnt + fntSize) throw new ComposerError('nds.truncatedDirectory');
          const child = r.u16(position); position += 2;
          walk(child - 0xf000, path + '/');
        } else {
          if (fileId >= fatSize / 8 || files.has(path)) throw new ComposerError('nds.invalidFileId', { fileId, path });
          const start = r.u32(fat + fileId * 8), end = r.u32(fat + fileId * 8 + 4);
          r.require(start, end - start);
          files.set(path, Object.freeze({ path, fileId, offset: start, size: end - start }));
          fileId++;
        }
      }
    };
    walk(0, '');
    return files;
  }
  file(path) {
    const entry = this.#files.get(path);
    if (!entry) throw new ComposerError('nds.fileNotFound', { path });
    return entry;
  }
  read(offset, length) { return this.#reader.copy(offset, length); }
  files() { return [...this.#files.values()]; }
  resource(path) {
    const r = this.#reader, idx = this.#pcIndex, bin = this.#pcBin;
    const bucket = 8 + nativePathHash(path) * 9;
    if (bucket + 9 > idx.size) throw new ComposerError('archive.invalidBucket', { path });
    const word = r.u32(idx.offset + bucket), second = r.u32(idx.offset + bucket + 4);
    const commonSize = ((word >>> 26) + (second & 65535) * 64) * 4;
    let relative, size = commonSize;
    if (word & 1) {
      let position = ((word & 0x3ffffff) * 2) >>> 2;
      const reader = new BinaryReader(r.copy(idx.offset, idx.size));
      const count = reader.u8(position++);
      let found = false;
      for (let i = 0; i < count; i++) {
        const candidateOffset = reader.u32(position) * 4; position += 4;
        let candidateSize = commonSize;
        if (i) { candidateSize = reader.u32(position) * 4; position += 8; }
        const character = reader.u8(position), at = reader.u8(position + 1); position += 3;
        if (!found && at < path.length && path.charCodeAt(at) === character) {
          relative = candidateOffset; size = candidateSize; found = true;
        }
      }
      if (!found) throw new ComposerError('archive.collisionMiss', { path });
    } else {
      relative = (word & 0x3ffffff) * 2;
    }
    if (relative > bin.size - size) throw new ComposerError('archive.resourceOutsideContainer', { path });
    return Object.freeze({ path, offset: bin.offset + relative, size,
      source: Object.freeze({ container: 'master/pc.bin', index: 'master/pc.idx', bucket }) });
  }
  readResource(path) {
    const entry = this.resource(path);
    return this.read(entry.offset, entry.size);
  }
  messageGroup(block,family = 'message') {
    const groups = this.indexedBlocks(...messageArchives[family]);
    const group = Number.isInteger(block) && groups[block];
    if (!group || !group.size || group.flags) throw new ComposerError('text.unavailableMessageGroup',{block});
    return new MessageGroup(this.read(group.offset,group.size));
  }
  indexedBlocks(indexPath, payloadPath) {
    const index = new BinaryReader(this.readResource(indexPath)), payload = this.resource(payloadPath);
    if (index.length < 4 || index.u32(0) !== 0) throw new ComposerError('archive.invalidBlockHeader');
    const count = Math.floor((index.length - 4) / 6);
    if (index.copy(4 + count * 6, index.length - 4 - count * 6).some(x => x)) {
      throw new ComposerError('archive.nonzeroIndexPadding');
    }
    const rows = [];
    for (let id = 0; id < count; id++) {
      const word = index.u32(4 + id * 6);
      rows.push({ id, flags: word & 7, relativeOffset: ((word & 0x7ffffff) >>> 3) * 4,
        indexTail: index.u16(8 + id * 6) });
    }
    return rows.map((row, i) => {
      const end = i + 1 < rows.length ? rows[i + 1].relativeOffset : payload.size;
      if (row.relativeOffset > end || end > payload.size) throw new ComposerError('archive.invalidBlockRange', { id: row.id });
      return Object.freeze({ ...row, path: payloadPath, offset: payload.offset + row.relativeOffset,
        size: end - row.relativeOffset });
    });
  }
  eventRows(layout) {
    const blocks = this.indexedBlocks('system/rom/entrydata_rom.idx', 'system/rom/entrydata.pak');
    const sentinel = blocks.pop();
    if (!sentinel || sentinel.size || sentinel.flags !== 7 || blocks.length !== 800) throw new ComposerError('archive.invalidEventTemplateIndex');
    const rows = [];
    for (let pair = 0; pair < blocks.length / 2; pair++) {
      const header = blocks[2 * pair], data = blocks[2 * pair + 1];
      if (header.flags || data.flags || header.size < 2) throw new ComposerError('archive.invalidEventPair', {pair});
      const count = this.#reader.u8(header.offset + 1);
      if (count * 60 > data.size) throw new ComposerError('archive.truncatedEventTemplates', {pair, count});
      if (layout === 'event-headers') {
        if (header.size !== 68) throw new ComposerError('archive.invalidEventPair', {pair});
        rows.push({pair, row:0, offset:header.offset});
      } else if (layout === 'event-unit-templates') {
        for (let row = 0; row < count; row++) rows.push({pair, row, offset:data.offset + row * 60});
      } else throw new ComposerError('archive.invalidEventLayout', {layout});
    }
    return rows;
  }
  systemTables() { return this.indexedBlocks('system/rom/sysdata_rom.idx', 'system/rom/sysdata.pak'); }
  verifyCandidate(candidate, expectedChanges) { return this.#reader.verifyCandidate(candidate, expectedChanges); }
  protectedRanges() { return this.#protectedRanges.slice(); }
  #readProtectedRanges() {
    const r = this.#reader;
    const ranges = [{ kind: 'header', offset: 0, size: 0x200 }];
    for (const [kind, header] of [['arm9', 0x20], ['arm7', 0x30]]) {
      const offset = r.u32(header), size = r.u32(header + 12); r.require(offset, size);
      const base = r.u32(header + 8), entry = (r.u32(header + 4) & 0xfffffffe) >>> 0;
      if (offset < 0x200 || entry < base || entry - base >= size) throw new ComposerError('code.invalidExecutableHeader', { kind });
      ranges.push({ kind, offset, size });
    }
    for (const [kind, header] of [['fnt', 0x40], ['fat', 0x48], ['arm9-overlay-table', 0x50], ['arm7-overlay-table', 0x58]]) {
      const offset = r.u32(header), size = r.u32(header + 4); r.require(offset, size);
      ranges.push({ kind, offset, size });
      if (!kind.endsWith('overlay-table')) continue;
      if (size % 32) throw new ComposerError('code.invalidOverlayTable');
      for (let at = offset; at < offset + size; at += 32) {
        const fileId = r.u32(at + 24), fat = r.u32(0x48), fatSize = r.u32(0x4c);
        if (fileId >= fatSize / 8) throw new ComposerError('code.invalidOverlayFile');
        const begin = r.u32(fat + fileId * 8), end = r.u32(fat + fileId * 8 + 4);
        r.require(begin, end - begin);
        ranges.push({ kind: kind.replace('-table', ''), overlayId: r.u32(at), offset: begin, size: end - begin });
      }
    }
    return ranges.map(x => Object.freeze(x));
  }
  locateCode({ cpu, overlayId = null, segment = 'main', ramAddress, size }) {
    if (!['arm9', 'arm7'].includes(cpu)) throw new ComposerError('code.invalidCpu', { cpu });
    const r = this.#reader;
    let offset, base, length;
    if (overlayId === null) {
      if (this.#identity.executableStorage?.[cpu] !== 'uncompressed') {
        throw new ComposerError('code.unsupportedStorage', { cpu });
      }
      const header = cpu === 'arm9' ? 0x20 : 0x30;
      offset = r.u32(header); base = r.u32(header + 8); length = r.u32(header + 12);
      let settings = null;
      for (let at = 0; at + 8 <= Math.min(length, 0x8000); at += 4) {
        if (r.u32(offset + at) === 0xdec00621 && r.u32(offset + at + 4) === 0x2106c0de) {
          settings = at - 0x1c; break;
        }
      }
      if (settings !== null && settings >= 0 && r.u32(offset + settings + 0x14)) {
        throw new ComposerError('code.unsupportedStorage', { cpu });
      }
      if (settings === null) {
        const candidates = [];
        for (let at = 4; at + 8 <= length; at += 4) {
          if (r.u32(offset + at) !== base + length) continue;
          const start = r.u32(offset + at - 4), tableBytes = base + length - start;
          if (start % 4 === 0 && tableBytes >= 0 && tableBytes < 0x100 && tableBytes % 12 === 0 &&
              start >= base && r.u32(offset + at + 4) >= base && r.u32(offset + at + 4) <= base + length) {
            candidates.push(at - 4);
          }
        }
        if (candidates.length > 1) throw new ComposerError('code.ambiguousAutoloadTable');
        if (candidates.length === 1) settings = candidates[0];
      }
      if (settings !== null && settings >= 0) {
        const begin = r.u32(offset + settings) - base, end = r.u32(offset + settings + 4) - base;
        const dataBegin = r.u32(offset + settings + 8) - base;
        if (begin < 0 || end < begin || end > length || (end - begin) % 12 || dataBegin < 0 || dataBegin > length) {
          throw new ComposerError('code.invalidAutoloadTable');
        }
        if (segment === 'main') length = dataBegin;
        else if (segment === 'autoload') {
          const regions = []; let cursor = dataBegin;
          for (let at = begin; at < end; at += 12) {
            const ram = r.u32(offset + at), bytes = r.u32(offset + at + 4);
            if (cursor > length - bytes) throw new ComposerError('code.invalidAutoloadTable');
            if (ramAddress >= ram && ramAddress - ram <= bytes - size) regions.push({ ram, bytes, rom: offset + cursor });
            cursor += bytes;
          }
          if (regions.length !== 1) throw new ComposerError('code.autoloadIdentityMismatch');
          ({ ram: base, bytes: length, rom: offset } = regions[0]);
        } else throw new ComposerError('code.invalidSegment');
      } else if (segment !== 'main') throw new ComposerError('code.autoloadTableUnavailable');
    } else {
      const header = cpu === 'arm9' ? 0x50 : 0x58;
      const table = r.u32(header), tableSize = r.u32(header + 4);
      r.require(table, tableSize);
      if (tableSize % 32) throw new ComposerError('code.invalidOverlayTable');
      const matches = [];
      for (let at = table; at < table + tableSize; at += 32) if (r.u32(at) === overlayId) matches.push(at);
      if (matches.length !== 1) throw new ComposerError('code.overlayIdentityMismatch', { cpu, overlayId });
      const at = matches[0], flags = r.u32(at + 28) >>> 24;
      if (flags & 1) throw new ComposerError('code.unsupportedCompressedOverlay', { cpu, overlayId });
      const fileId = r.u32(at + 24), fat = r.u32(0x48), fatSize = r.u32(0x4c);
      if (fileId >= fatSize / 8) throw new ComposerError('code.invalidOverlayFile');
      offset = r.u32(fat + fileId * 8); base = r.u32(at + 4); length = r.u32(at + 8);
      if (r.u32(fat + fileId * 8 + 4) - offset !== length) throw new ComposerError('code.overlaySizeMismatch');
    }
    if (!Number.isSafeInteger(ramAddress) || !Number.isSafeInteger(size) || size < 1 ||
        ramAddress < base || ramAddress - base > length - size) {
      throw new ComposerError('code.addressOutsideRegion', { cpu, overlayId, ramAddress, size });
    }
    const result = { cpu, overlayId, romOffset: offset + ramAddress - base, size, ramAddress };
    r.require(result.romOffset, size);
    return Object.freeze(result);
  }
}
