import { BinaryReader, ComposerError } from './binary.mjs';
import { cleanWesternGlyphs } from './catalog/clean-western-glyphs.mjs';

// Retail English, resolved by PartyMenu_BuildUnitTypeRows, PartyMenu_BuildAbilityRows
// and PartyMenu_BuildBankedItemRows in overlay 11.
const domains = new Map([
  ['jobs', { block: 1, count: 163 }],
  ['abilities', { block: 3, count: 891 }],
  ['items', { block: 11, count: 635 }],
]);

/** Read-only name index using the clean retail font transcription. */
export class RetailEntityNames {
  #rows = new Map();
  constructor(rom) {
    const blocks = rom.indexedBlocks('system/rom/JD_message_rom_0.idx', 'system/rom/JD_message_0.pak');
    for (const [domain, { block, count }] of domains) {
      const location = blocks[block];
      if (!location || location.flags) throw new ComposerError('text.unsupportedNameBlock', { block });
      const data = new BinaryReader(rom.read(location.offset, location.size));
      const total = data.u16(0);
      if (total < count) throw new ComposerError('text.missingNameRows', { domain, count, total });
      let previousEnd = 2 + total * 10;
      data.require(0, previousEnd);
      const names = [];
      for (let id = 0; id < count; id++) {
        const header = 2 + id * 10;
        const size = data.u32(header), offset = data.u32(header + 4);
        const messageId = block * 1000 + id;
        if (offset < previousEnd) throw new ComposerError('text.overlappingName', { messageId });
        const bytes = data.copy(offset, size);
        previousEnd = offset + size;
        const end = bytes.indexOf(0);
        if (end < 0 || bytes.subarray(end).some(value => value !== 0)) {
          throw new ComposerError('text.invalidNameTerminator', { messageId });
        }
        let name = '';
        for (const byte of bytes.subarray(0, end)) {
          const glyph = cleanWesternGlyphs[byte - 1];
          if (byte > 168 || typeof glyph !== 'string' || !glyph.length) {
            throw new ComposerError('text.unmappedNameByte', { messageId, byte });
          }
          name += glyph;
        }
        names.push(Object.freeze({ id, messageId, name, offset: location.offset + offset,
          byteLength: size, lines: data.u16(header + 8) }));
      }
      this.#rows.set(domain, names);
    }
  }
  get(domain, id) {
    const record = Number.isInteger(id) && this.#rows.get(domain)?.[id];
    if (!record) throw new ComposerError('text.entityNameOutsideDomain', { domain, id });
    return record;
  }
  list(domain) {
    if (!this.#rows.has(domain)) throw new ComposerError('text.unknownNameDomain', { domain });
    return this.#rows.get(domain).slice();
  }
}
