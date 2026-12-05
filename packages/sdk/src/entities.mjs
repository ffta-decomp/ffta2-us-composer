import { ComposerError, sha256 } from './binary.mjs';
import { NativeRom } from './native-rom.mjs';
import { ScriptProgram } from './script-program.mjs';

const resourceBindings = new Set(['script-entry','script-missing-entry','script-program','script-parameter-layout','resource-file']);

export class EntityRegistry {
  #entries = new Map();
  #storageIds = new Map();
  #verifiedBindings = new WeakMap();
  register(definition) {
    if (!/^[a-z][a-z0-9.-]+$/.test(definition.id) || this.#entries.has(definition.id)) {
      throw new ComposerError('entity.invalidOrDuplicateId', { id: definition.id });
    }
    for (const locale of ['zh-Hans', 'en']) {
      if (!definition.locales?.[locale]?.name || !definition.locales[locale].description) {
        throw new ComposerError('entity.missingTranslation', { id: definition.id, locale });
      }
    }
    if (!definition.evidence?.length || !definition.implementation?.length) {
      throw new ComposerError('entity.missingEvidence', { id: definition.id });
    }
    for (const binding of definition.implementation) {
      if (resourceBindings.has(binding.kind)) {
        if (typeof binding.resourcePath !== 'string' || (['script-entry','script-missing-entry'].includes(binding.kind) && !Number.isSafeInteger(binding.functionId)) ||
            !/^[0-9a-f]{64}$/.test(binding.sha256)) {
          throw new ComposerError('entity.invalidImplementationBinding', { id: definition.id });
        }
        if (binding.compatibleSha256 !== undefined && (binding.kind !== 'script-entry' ||
            !Array.isArray(binding.compatibleSha256) || binding.compatibleSha256.some(hash => !/^[0-9a-f]{64}$/.test(hash)))) {
          throw new ComposerError('entity.invalidImplementationBinding', { id: definition.id });
        }
      } else if (binding.kind === 'system-table-range') {
        if (![binding.tableId,binding.offset,binding.size].every(Number.isSafeInteger) ||
            binding.tableId < 0 || binding.offset < 0 || binding.size < 1 || !/^[0-9a-f]{64}$/.test(binding.sha256)) {
          throw new ComposerError('entity.invalidImplementationBinding', { id: definition.id });
        }
      } else if (!['arm9', 'arm7'].includes(binding.cpu) || !Number.isSafeInteger(binding.ramAddress) ||
          !Number.isSafeInteger(binding.size) || binding.size < 1 || !/^[0-9a-f]{64}$/.test(binding.sha256)) {
        throw new ComposerError('entity.invalidImplementationBinding', { id: definition.id });
      }
    }
    const stored = structuredClone(definition);
    this.#entries.set(stored.id, stored);
    if (stored.storage) {
      const {space, value} = stored.storage;
      if (!this.#storageIds.has(space)) this.#storageIds.set(space, new Map());
      const ids = this.#storageIds.get(space);
      // Multiple definitions may share storage. Bare numeric lookup then has no unique result.
      ids.set(value, ids.has(value) ? null : stored.id);
    }
  }
  get(id) {
    const entry = this.#entries.get(id);
    if (!entry) throw new ComposerError('entity.notRegistered', { id });
    return structuredClone(entry);
  }
  enumerate(kind) {
    return [...this.#entries.values()].filter(x => !kind || x.kind === kind).map(x => structuredClone(x));
  }
  async withVerifiedExtensions(definitions, rom) {
    if (!definitions.length) return this;
    const candidates = new EntityRegistry();
    const verified = [];
    for (const definition of definitions) {
      candidates.register(definition);
      if ((await candidates.inspectImplementation(definition.id, rom)).status === 'verified') {
        verified.push(definition);
      }
    }
    if (!verified.length) return this;
    const scoped = new EntityRegistry();
    scoped.#entries = new Map(this.#entries);
    scoped.#storageIds = new Map([...this.#storageIds].map(([space, ids]) => [space, new Map(ids)]));
    scoped.#verifiedBindings = candidates.#verifiedBindings;
    for (const definition of verified) {
      const {space, value} = definition.storage ?? {};
      if (definition.replaces === true) {
        const previous = scoped.#entries.get(definition.id);
        if (!previous || previous.kind !== definition.kind ||
            previous.storage?.space !== space || previous.storage?.value !== value) {
          throw new ComposerError('entity.invalidExtensionReplacement', { id: definition.id });
        }
        scoped.#entries.delete(definition.id);
        if (scoped.#storageIds.get(space)?.get(value) === definition.id) scoped.#storageIds.get(space).delete(value);
      } else if (scoped.#storageIds.get(space)?.has(value)) {
        throw new ComposerError('entity.extensionStorageCollision', { space, value });
      }
      scoped.register(definition);
    }
    return scoped;
  }
  async inspectImplementation(id, rom) {
    const entry = this.get(id), checks = [];
    // Many entity references share a native consumer. Reuse checks only within the same immutable ROM.
    let cache = this.#verifiedBindings.get(rom);
    if (!cache && rom instanceof NativeRom) {
      cache = new Map();
      this.#verifiedBindings.set(rom, cache);
    }
    for (const binding of entry.implementation) {
      const key = JSON.stringify(binding);
      if (cache?.has(key)) {
        checks.push(structuredClone(cache.get(key)));
        continue;
      }
      try {
        const isResource = resourceBindings.has(binding.kind);
        let location;
        if (binding.kind === 'system-table-range') {
          const table = rom.systemTables()[binding.tableId];
          if (!table || table.flags || binding.offset > table.size - binding.size) {
            throw new ComposerError('entity.invalidTableRange', { tableId:binding.tableId });
          }
          location = {romOffset:table.offset+binding.offset,size:binding.size,tableId:binding.tableId};
        } else {
          location = isResource ? rom.resource(binding.resourcePath) : rom.locateCode(binding);
        }
        const payload = rom.read(isResource ? location.offset : location.romOffset, location.size);
        let actual;
        if (binding.kind === 'script-parameter-layout') {
          for (const at of binding.int32Operands) {
            if (!Number.isSafeInteger(at) || at < 4 || at+4 > payload.length ||
                payload[at-4] !== 0 || payload[at-3] !== 8) throw new ComposerError('script.expectedPushInt', {at});
            payload.fill(0,at,at+4);
          }
          actual = await sha256(payload);
        } else if (binding.kind === 'script-missing-entry') {
          actual = await new ScriptProgram(payload).missingFingerprint(binding.functionId);
        } else if (binding.kind === 'script-entry') {
          actual = (await new ScriptProgram(payload).fingerprint(binding.functionId)).sha256;
        } else {
          actual = await sha256(payload);
        }
        checks.push({ namespace: binding.namespace, symbol: binding.symbol,
          expected: binding.sha256, actual,
          matches: actual === binding.sha256 || binding.compatibleSha256?.includes(actual) === true, location });
        cache?.set(key, structuredClone(checks[checks.length - 1]));
      } catch (error) {
        if (!(error instanceof ComposerError)) throw error;
        checks.push({ namespace: binding.namespace, symbol: binding.symbol,
          matches: false, reason: error.code });
      }
    }
    return Object.freeze({ id, status: checks.every(x => x.matches) ? 'verified' : 'modified', checks });
  }
  resolveStorage(space, value) {
    const id = this.#storageIds.get(space)?.get(value);
    if (!id) throw new ComposerError('entity.unresolvedStorageValue', { space, value });
    return entityRef(id);
  }
}

/** Explicit entity references prevent enum fields becoming anonymous numbers. */
export function entityRef(id) {
  if (typeof id !== 'string') throw new ComposerError('entity.referenceMustUseStableId');
  return Object.freeze({ type: 'entity-reference', id });
}
