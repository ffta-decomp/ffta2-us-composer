import { ComposerError } from './binary.mjs';

export class SchemaRegistry {
  #tables = new Map();
  register(definition) {
    const table = Number.isSafeInteger(definition.tableId) && definition.tableId >= 0;
    const resource = typeof definition.resourcePath === 'string' && definition.resourcePath.length > 0;
    const eventStride = {'event-headers':68, 'event-unit-templates':60}[definition.layout];
    if (definition.layout !== undefined && (!eventStride || definition.stride !== eventStride ||
        definition.resourcePath !== 'system/rom/entrydata.pak' || definition.recordCount !== undefined)) {
      throw new ComposerError('schema.invalidTable');
    }
    if (typeof definition.id !== 'string' || this.#tables.has(definition.id) ||
        table === resource || (resource && (definition.tableId !== undefined || (!eventStride && definition.recordCount !== 1))) ||
        !Number.isSafeInteger(definition.stride) || definition.stride < 1) {
      throw new ComposerError('schema.invalidTable');
    }
    const keys = new Set(), masks = new Map();
    for (const field of definition.fields ?? []) {
      if (!field.id || keys.has(field.id) || !['number', 'entity', 'boolean'].includes(field.kind) ||
          ![1, 2, 4].includes(field.width) || !Number.isSafeInteger(field.offset) ||
          field.offset < 0 || field.offset + field.width > definition.stride) {
        throw new ComposerError('schema.invalidField', { table: definition.id, field: field.id });
      }
      keys.add(field.id);
      if (!field.evidence?.length || !field.guardEntities?.length ||
          (field.kind === 'entity' && !field.entitySpace)) throw new ComposerError('schema.missingEvidence', { field: field.id });
      for (const locale of ['zh-Hans', 'en']) {
        if (!field.locales?.[locale]?.name || !field.locales[locale].description) {
          throw new ComposerError('schema.missingTranslation', { field: field.id, locale });
        }
      }
      const bit = field.bitOffset ?? 0, bits = field.bitLength ?? field.width * 8;
      if (!Number.isSafeInteger(bit) || !Number.isSafeInteger(bits) || bit < 0 || bits < 1 || bit + bits > field.width * 8 ||
          (field.kind === 'boolean' && bits !== 1)) throw new ComposerError('schema.invalidBitField');
      for (let i = bit; i < bit + bits; i++) {
        const at = field.offset + Math.floor(i / 8), mask = 1 << (i % 8);
        if ((masks.get(at) ?? 0) & mask) throw new ComposerError('schema.overlappingFields', { field: field.id });
        masks.set(at, (masks.get(at) ?? 0) | mask);
      }
    }
    this.#tables.set(definition.id, structuredClone(definition));
  }
  get(id) {
    if (!this.#tables.has(id)) throw new ComposerError('schema.tableNotRegistered', { id });
    return structuredClone(this.#tables.get(id));
  }
  enumerate() { return [...this.#tables.values()].map(x => structuredClone(x)); }
}
