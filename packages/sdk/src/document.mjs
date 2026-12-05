import { analyzeAbilityArea } from './ability-area-analysis.mjs';
import { analyzeAbilityCast } from './ability-cast-analysis.mjs';
import { analysisText } from './analysis-text.mjs';
import { contextualConclusion, retailCallbackUsers } from './callback-context.mjs';
import { prepareMenuArtwork } from './menu-artwork.mjs';
import { messageArchives } from './message-paths.mjs';
import { questIndex, questPayload, readQuestRecord } from './quest-text.mjs';
import { MessageCodec } from './message-codec.mjs';
import { canWriteMessageProfile, messageProfileLanguage } from './message-profile.mjs';
import { compileMessageProject, readEditableMessage } from './message-project.mjs';
import { prepareMessagePatches, verifyMessageResources } from './message-archive.mjs';
import { entityRef } from './entities.mjs';
import { RetailEntityNames } from './entity-names.mjs';
import { NativeRom, RETAIL_US_REV0 } from './native-rom.mjs';
import { BinaryReader, ComposerError, sha256 } from './binary.mjs';
import { SchemaRegistry } from './schema.mjs';

function rawValue(bytes, field) {
  let value = BigInt(new BinaryReader(bytes)[`u${field.width * 8}`](0));
  const bits = BigInt(field.bitLength ?? field.width * 8), bit = BigInt(field.bitOffset ?? 0);
  value = (value >> bit) & ((1n << bits) - 1n);
  if (field.signed && value >= (1n << (bits - 1n))) value -= 1n << bits;
  return Number(value);
}

/** Typed fixed-record transactions. Resource relocation/text repacking is a separate writer layer. */
export class RomDocument {
  #rom;
  #schemas;
  #entities;
  #tables = new Map();
  #entityStates = new Map();
  #pending = new Map();
  #messages = new Map();
  #skillMessageGroups = new Map();
  #skillMessageCodec;
  #retailSource;
  #castAnalysis;
  #activeRomExtensions;
  #undo = [];
  #redo = [];
  #frozen = false;
  static async open(bytes, { schemas, entities, acceptedIdentities, extensions = [],
    messageProfiles, castAnalysis, romExtensions = [] } = {}) {
    if (!schemas || !entities) throw new ComposerError('document.registriesRequired');
    const rom = acceptedIdentities
      ? await NativeRom.open(bytes, { acceptedIdentities, messageProfiles })
      : await NativeRom.openCompatible(bytes, { messageProfiles });
    entities = await entities.withVerifiedExtensions(extensions, rom);
    const activeRomExtensions = [];
    const extensionIds = new Set();
    for (const extension of romExtensions) {
      if (extension.schema !== 'ffta2-us-composer.rom-extension/1' ||
          typeof extension.id !== 'string' || !extension.id || extensionIds.has(extension.id) ||
          typeof extension.matchesRom !== 'function') throw new ComposerError('document.invalidRomExtension');
      extensionIds.add(extension.id);
      if (!await extension.matchesRom(rom)) continue;
      activeRomExtensions.push(extension.id);
      entities = await entities.withVerifiedExtensions(extension.entities ?? [], rom);
      if (extension.schemas?.length) {
        const definitions = new Map(schemas.enumerate().map(schema => [schema.id, schema]));
        const known = new Set(entities.enumerate().map(entity => entity.id));
        for (const schema of extension.schemas) {
          const prior = new Map(definitions.get(schema.id)?.fields.map(field => [field.id, field]));
          const fields = schema.fields.map(field =>
            field.guardEntities.every(id => known.has(id)) ? field : prior.get(field.id)).filter(Boolean);
          definitions.set(schema.id, {...schema,fields});
        }
        schemas = new SchemaRegistry();
        for (const schema of definitions.values()) schemas.register(schema);
      }
      if (extension.analyzeCast) {
        const previous = castAnalysis ?? analyzeAbilityCast;
        castAnalysis = (context, locale) => extension.analyzeCast(context, locale, previous(context, locale));
      }
    }
    const doc = new RomDocument(rom, schemas, entities, castAnalysis, activeRomExtensions);
    await doc.#prepare();
    return doc;
  }
  constructor(rom, schemas, entities, castAnalysis = analyzeAbilityCast, activeRomExtensions = []) {
    this.#rom = rom; this.#schemas = schemas; this.#entities = entities;
    this.#castAnalysis = castAnalysis;
    this.#activeRomExtensions = Object.freeze([...activeRomExtensions]);
    this.#retailSource = rom.identity.sha256 === RETAIL_US_REV0.sha256;
  }
  async #prepare() {
    for (const entity of this.#entities.enumerate()) await this.#inspect(entity.id);
    const blocks = this.#rom.systemTables();
    for (const schema of this.#schemas.enumerate()) {
      const block = schema.resourcePath ? this.#rom.resource(schema.resourcePath) : blocks[schema.tableId];
      const rows = schema.layout ? this.#rom.eventRows(schema.layout) : null;
      if (!block || (block.flags ?? 0) !== 0 || (!rows && block.size % schema.stride) ||
          (schema.recordCount !== undefined && block.size / schema.stride !== schema.recordCount)) {
        throw new ComposerError('document.tableLayoutMismatch', { table: schema.id });
      }
      this.#tables.set(schema.id, { schema, block, rows, count: rows?.length ?? block.size / schema.stride });
      for (const field of schema.fields) {
        for (const id of field.guardEntities) await this.#inspect(id);
      }
    }
  }
  async #inspect(id) {
    if (!this.#entityStates.has(id)) this.#entityStates.set(id, await this.#entities.inspectImplementation(id, this.#rom));
    return this.#entityStates.get(id);
  }
  readRetailNames() { return new RetailEntityNames(this.#rom); }
  get identity() { return this.#rom.identity; }
  get activeRomExtensions() { return this.#activeRomExtensions; }
  get hasUnverifiedImplementations() {
    return [...this.#entityStates.values()].some(state => state.status !== 'verified');
  }
  get dirtyCount() { return this.#pending.size + this.#messages.size; }
  messageGroups(family = 'message') {
    return this.#rom.indexedBlocks(...messageArchives[family])
      .filter(block => !block.flags && block.size >= 2)
      .map(block => ({group:block.id, count:new BinaryReader(this.#rom.read(block.offset,2)).u16(0)}))
      .filter(group => group.count);
  }
  questPreviews() {
    const codec = this.messageCharset && this.#messageCodec();
    return this.#rom.indexedBlocks(questIndex,questPayload).slice(0,-1).map(block => {
      const index = block.id, id = `questtext:0:${index}:0`;
      if (!codec) return {index, preview:'', error:'text.charsetSourceMismatch'};
      try {
        if (block.flags) throw new ComposerError('text.invalidQuestIndex',{index});
        const row = readQuestRecord(this.#rom.read(block.offset,block.size));
        const tokens = this.#messages.get(id)?.tokens ?? codec.decode(row.payload,id);
        return {index,preview:tokens.filter(t => t.kind === 'text').map(t => t.text).join(' ').slice(0,80)};
      } catch (error) {
        if (!(error instanceof ComposerError)) throw error;
        return {index,preview:'',error:error.code};
      }
    });
  }
  messagePreviews(group,family = 'message') {
    const archive = this.#rom.messageGroup(group,family);
    const codec = this.messageCharset && this.#messageCodec();
    return Array.from({length:archive.count}, (_,index) => {
      const id = `${family}:0:${group}:${index}`;
      if (!codec) return {index, preview:'', error:'text.charsetSourceMismatch'};
      try {
        const tokens = this.#messages.get(id)?.tokens ?? codec.decode(archive.record(index).payload,id);
        const preview = tokens.filter(t => t.kind === 'text').map(t => t.text).join(' ').slice(0,80);
        return {index, preview};
      } catch (error) {
        if (!(error instanceof ComposerError)) throw error;
        return {index, preview:'', error:error.code};
      }
    });
  }
  readMessage(id) {
    return structuredClone(this.#messages.get(id) ?? readEditableMessage(this.#rom,id));
  }
  get messageCharset() { return this.#rom.identity.textProfile; }
  get messageCharsetLabels() { return this.#rom.messageProfileExtension?.labels ?? null; }
  #messageCodec() { return new MessageCodec(this.#rom.messageProfileExtension ?? this.messageCharset); }
  get canEditMessages() { return canWriteMessageProfile(this.messageCharset); }
  #messageProject(edits) {
    return {schema:'ffta2-us-composer.message-project/1', source:this.identity.sha256, charset:this.messageCharset, edits};
  }
  setMessageText(id, spans) {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    if (this.messageCharset && !this.canEditMessages) {
      throw new ComposerError('text.charsetReadOnly',{messageId:id,profile:this.messageCharset});
    }
    const source = readEditableMessage(this.#rom,id);
    const slots = source.tokens.filter(token => token.kind === 'text');
    if (!Array.isArray(spans) || spans.length !== slots.length ||
        spans.some(span => typeof span !== 'string' || /[\r\n]/u.test(span))) {
      throw new ComposerError('text.invalidMessageSpans',{id});
    }
    const dirty = slots.some((token,i) => token.text !== spans[i]);
    slots.forEach((token,i) => { token.text = spans[i]; });
    const next = dirty ? source : undefined;
    const previous = this.#messages.get(id);
    const layout = next ? compileMessageProject(this.#rom,this.#messageProject([next])).layout[0] : undefined;
    if (JSON.stringify(next) !== JSON.stringify(previous)) this.#commit([{key:id, message:true, previous, next}]);
    return layout;
  }
  get canUndo() { return this.#undo.length > 0; }
  get canRedo() { return this.#redo.length > 0; }
  tables() {
    return [...this.#tables.values()].map(x => ({ id: x.schema.id, count: x.count,
      fields: x.schema.fields.map(f => ({ ...structuredClone(f), implementation:
        f.guardEntities.every(id => this.#entityStates.get(id)?.status === 'verified') ? 'verified' : 'modified' })) }));
  }
  eventTemplateLocations() {
    return this.#tables.get('eventTemplates').rows.map(({pair, row}) => ({pair, row}));
  }
  recordIdentity(table, index, locale = 'zh-Hans') {
    const record = this.record(table,index);
    const en = locale === 'en';
    const ref = field => {
      try { return this.#entities.get(record.read(field).id); }
      catch (error) {
        if (error.code !== 'entity.unresolvedStorageValue') throw error;
        return null;
      }
    };
    const label = entity => entity && this.#displayEntityName(entity,locale);
    if (table === 'eventTemplates') {
      const {pair, row} = this.#tables.get(table).rows[index];
      const name = ref('nameOverride'), template = ref('characterTemplate'), unitType = ref('unitType');
      const type = unitType?.storage.value || !template?.storage.value ? label(unitType) : label(template);
      const location = en ? 'Event pair '+pair+' · Unit '+(row+1) : '事件组 '+pair+' · 单位 '+(row+1);
      return {id:'event-unit:'+pair+':'+row, name:(name?.storage.value ? label(name) : type) || location,
        context:location, filter:{value:pair,label:en ? 'Event pair '+pair : '事件组 '+pair}, pair, row};
    }
    if (table === 'eventHeaders') {
      const location = en ? 'Event pair '+index : '事件组 '+index;
      return {id:'event-deployment:'+index, name:location, pair:index};
    }
    if (table === 'abilityEntries') {
      const ability = ref('ability');
      const entry = this.#entities.get(this.recordEntity(table,index).id);
      return {id:entry.id, name:label(ability) ?? label(entry)};
    }
    const entity = this.#entities.get(this.recordEntity(table,index).id);
    const name = label(entity);
    const identity = {id:entity.id, name:table === 'jobs' ? name.replace(/ · \d+$/u,'') : name};
    const classification = table === 'jobs' ? ref('unit.group') : table === 'equipment' ? ref('category') : null;
    if (classification) identity.filter = {value:classification.storage.value, label:label(classification)};
    return identity;
  }
  locateRecordIdentity(id) {
    const deployment = /^event-deployment:(\d+)$/u.exec(id);
    if (deployment) {
      const index = Number(deployment[1]);
      return index < this.#tables.get('eventHeaders').count ? {tableId:'eventHeaders',index} : null;
    }
    const unit = /^event-unit:(\d+):(\d+)$/u.exec(id);
    if (unit) {
      const pair = Number(unit[1]), row = Number(unit[2]);
      const index = this.#tables.get('eventTemplates').rows.findIndex(entry => entry.pair === pair && entry.row === row);
      return index >= 0 ? {tableId:'eventTemplates',index} : null;
    }
    try { return this.recordForEntity(id); }
    catch (error) {
      if (error.code !== 'entity.notRegistered') throw error;
      return null;
    }
  }
  #field(tableId, record, fieldId) {
    const table = this.#tables.get(tableId);
    if (!table) throw new ComposerError('document.tableNotRegistered', { tableId });
    if (!Number.isSafeInteger(record) || record < 0 || record >= table.count) throw new ComposerError('document.recordOutsideTable', { tableId, record });
    const field = table.schema.fields.find(f => f.id === fieldId);
    if (!field) throw new ComposerError('document.fieldNotRegistered', { fieldId });
    return { ...table, field, record, tableId, offset: (table.rows?.[record].offset ?? table.block.offset + record * table.schema.stride) + field.offset,
      key: `${tableId}:${record}:${fieldId}` };
  }
  #analysisParts(source, locale) {
    return analysisText(source, ref => {
      try {
        const id = ref.id ?? this.#entities.resolveStorage(ref.space,ref.value).id;
        return {id, name:this.#displayEntityName(this.#entities.get(id),locale)};
      } catch (error) {
        if (!['entity.notRegistered','entity.unresolvedStorageValue'].includes(error.code)) throw error;
        return null;
      }
    });
  }
  abilityAnalysis(index, locale = 'zh-Hans', {includeOriginalUsers = true} = {}) {
    const tableId = 'abilities';
    const inspect = (fieldId, sourceTable = tableId, sourceIndex = index) => {
      const {field} = this.#field(sourceTable,sourceIndex,fieldId);
      const stateOK = field.guardEntities.every(id => this.#entityStates.get(id)?.status === 'verified');
      let value;
      try {
        value = this.read(sourceTable,sourceIndex,fieldId);
      } catch (error) {
        if (error.code !== 'entity.unresolvedStorageValue') throw error;
        return {raw:error.details.value, verified:false, unresolved:true, conclusion:null, evidence:[]};
      }
      if (field.kind !== 'entity') return {name:field.locales[locale].name, value, verified:stateOK};
      const entity = this.entity(value.id);
      const verified = stateOK && entity.implementationState.status === 'verified';
      const {space,value:raw} = entity.storage;
      const contextual = verified && contextualConclusion(entity.id,index,locale);
      const parts = verified
        ? contextual ? this.#analysisParts(contextual,locale) : entity.locales[locale].descriptionParts
        : [];
      return {name:entity.locales[locale].name, id:entity.id, raw, verified,
        conclusion:verified ? parts.map(part => part.text).join('') : null, conclusionParts:parts,
        evidence:verified ? entity.evidence : [], originalUsers:includeOriginalUsers ? retailCallbackUsers(this.#rom,space,raw).map(id=>this.#retailAbilityContext(id,locale)) : []};
    };
    const slots = [];
    const traversalVerified = this.#entityStates.get('target.end-effect-list')?.status === 'verified';
    for (let i=0;traversalVerified && i<4;i++) {
      const prefix = 'effects.'+i+'.';
      const targetRule = inspect(prefix+'targetRule');
      if (targetRule.id === 'target.end-effect-list') break;
      slots.push({targetRule, hitRule:inspect(prefix+'hitRule'),
        valueRule:inspect(prefix+'valueRule'), operation:inspect(prefix+'operation')});
    }
    const geometry = Object.fromEntries(['shape','range','parameter','height'].map(key =>
      [key,inspect('geometry.'+key)]));
    const includeCaster = inspect('target.includeCaster');
    const adjacentDiamond = geometry.shape.raw === 0 && geometry.range.value === 1;
    const adjacentWeapon = adjacentDiamond && !includeCaster.value
      ? { range:inspect('range.tiles','equipment',0), category:inspect('category','equipment',0) } : null;
    const firstTarget = inspect('effects.0.targetRule');
    const firstOperation = inspect('effects.0.operation');
    const placesObject = firstTarget.raw === 8 && firstOperation.raw === 0x96;
    const areaReadsIncludeCaster = adjacentDiamond || [5,15].includes(geometry.shape.raw);
    geometry.stages = (includeCaster.verified || !areaReadsIncludeCaster) ? analyzeAbilityArea(geometry,
      {includeCaster:includeCaster.value, adjacentWeapon, ability:index, placesObject}, locale) : null;
    const cast = this.#castAnalysis({index, menu:inspect('menu.routine'), geometry, includeCaster,
      equipment:inspect('menu.equipmentRequirement'),
      reflectable:inspect('target.reflectable'), traversalVerified, slots,
      skipTileOccupant:inspect('target.skipTileOccupant'),
      stickyFingers:inspect('reaction.stickyFingers'),bypassReactions:inspect('reaction.bypass'),
      isVerified:id => this.#entityStates.get(id)?.status === 'verified',
      option:(space,value) => {
        const entity = this.#entities.get(this.#entities.resolveStorage(space,value).id);
        return {entity:entityRef(entity.id),value,name:entity.locales[locale].name};
      }}, locale);
    const power = inspect('power.parameter');
    return {original:this.#retailAbilityContext(index,locale), traversalVerified, geometry, slots, cast,
      powerParameter:power.verified ? power.value : null};
  }
  abilityOverview(entityId, locale = 'zh-Hans') {
    const preview = this.entityPreview(entityId,locale);
    const address = this.recordForEntity(entityId);
    let baseCost = null;
    if (address?.tableId === 'abilities') {
      const {field} = this.#field('abilities',address.index,'cost.base');
      if (field.guardEntities.every(id => this.#entityStates.get(id)?.status === 'verified')) {
        baseCost = this.read('abilities',address.index,'cost.base');
      }
    }
    return {...preview, address, baseCost};
  }
  recordEntity(tableId, index) {
    const table = this.#tables.get(tableId);
    if (!table || !Number.isSafeInteger(index) || index < 0 || index >= table.count) {
      throw new ComposerError('document.recordOutsideTable', {tableId, index});
    }
    const mapping = table.schema.recordEntity;
    if (!mapping) throw new ComposerError('document.recordEntityNotRegistered', {tableId});
    return this.#entities.resolveStorage(mapping.space, mapping.first + index);
  }
  recordForEntity(id) {
    const {storage} = this.#entities.get(id);
    for (const [tableId, table] of this.#tables) {
      const mapping = table.schema.recordEntity;
      if (!mapping || !storage || mapping.space !== storage.space) continue;
      const index = storage.value - mapping.first;
      if (index >= 0 && index < table.count) return {tableId, index};
    }
    return null;
  }
  record(tableId, record) {
    const table = this.#tables.get(tableId);
    if (!table || !Number.isSafeInteger(record) || record < 0 || record >= table.count) throw new ComposerError('document.recordOutsideTable');
    return Object.freeze({ read: fieldId => this.read(tableId, record, fieldId),
      set: (fieldId, value) => this.set(tableId, record, fieldId, value) });
  }
  /** Resolve the current inclusive group range before per-unit menu eligibility checks. */
  commandSetEntries(group) {
    const row = this.record('abilityGroups', group);
    if (group === 0) return [];
    if (this.#entityStates.get('code.group-range')?.status !== 'verified') {
      throw new ComposerError('field.implementationNotVerified', { tableId:'abilityGroups' });
    }
    const first = this.#entities.get(row.read('entries.first').id).storage.value;
    const last = this.#entities.get(row.read('entries.last').id).storage.value;
    const maxEntry = this.#tables.get('abilityEntries').count - 1;
    const entries = [];
    for (let index = first; index <= last; index++) {
      const record = Math.min(index, maxEntry);
      entries.push({ index, record, ability:this.read('abilityEntries', record, 'ability') });
    }
    return entries;
  }
  /** Snapshot the current table references, including edits, before unit-specific filtering. */
  abilitySources() {
    for (const id of ['code.group-range', 'code.item-learning']) {
      if (this.#entityStates.get(id)?.status !== 'verified') {
        throw new ComposerError('field.implementationNotVerified', { entity: id });
      }
    }
    const sources = new Map(this.#entities.enumerate('ability').map(({id}) => [
      id, { ability: entityRef(id), entries: [], commandSets: [], teachingSlots: [] },
    ]));
    const ref = (space, index) => this.#entities.resolveStorage(space, index);
    const empty = ref('ability.identity', 0);
    for (let record = 0; record < this.#tables.get('abilityEntries').count; record++) {
      const ability = this.read('abilityEntries', record, 'ability');
      sources.get(ability.id).entries.push(ref('abilityGroup.entryIndex', record));
    }
    for (let group = 1; group < this.#tables.get('abilityGroups').count; group++) {
      const commandSet = ref('abilityGroup.identity', group);
      const seen = new Set();
      for (const {index, ability} of this.commandSetEntries(group)) {
        if (ability.id === empty.id || seen.has(ability.id)) continue;
        seen.add(ability.id);
        sources.get(ability.id).commandSets.push({ commandSet, firstEntry: ref('abilityGroup.entryIndex', index) });
      }
    }
    for (let item = 1; item < this.#tables.get('equipment').count; item++) {
      for (let slot = 0; slot < 3; slot++) {
        const ability = this.read('equipment', item, `learning.${slot}.ability`);
        if (ability.id === empty.id) continue;
        sources.get(ability.id).teachingSlots.push({ item: ref('inventory.item', item), slot,
          jobLabel: this.read('equipment', item, `learning.${slot}.label`) });
      }
    }
    return sources;
  }
  /** Replace the destination with a command entry from the authenticated, unedited input. */
  copyCommandEntry(destination, sourceRef) {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    const tableId = 'abilityEntries';
    this.record(tableId, destination);
    if (sourceRef?.type !== 'entity-reference') throw new ComposerError('entity.referenceRequired');
    const entity = this.entity(sourceRef.id);
    const table = this.#tables.get(tableId);
    const source = entity.storage?.value;
    if (entity.storage?.space !== 'abilityGroup.entryIndex' || source >= table.count) {
      throw new ComposerError('entity.incompatibleStorageSpace');
    }
    if (entity.implementationState.status !== 'verified' || table.schema.fields.some(
      field => field.guardEntities.some(id => this.#entityStates.get(id)?.status !== 'verified'))) {
      throw new ComposerError('field.implementationNotVerified', { tableId });
    }
    const stride = table.schema.stride;
    const offset = table.block.offset + destination * stride;
    const sourceOffset = table.block.offset + source * stride;
    const bytes = this.#rom.read(sourceOffset, stride);
    const original = this.#rom.read(offset, stride);
    const key = this.#templateKey(destination);
    const changes = [];
    for (const [fieldKey, previous] of this.#pending) {
      const d = previous.descriptor;
      if (d.tableId === tableId && d.record === destination && key !== fieldKey) {
        changes.push({key:fieldKey, previous, next:undefined});
      }
    }
    const previous = this.#pending.get(key);
    const descriptor = {...table,tableId,record:destination,offset,key};
    const next = bytes.some((byte,i)=>byte!==original[i]) ? {
      kind:'entry-template', descriptor, value:structuredClone(sourceRef), sourceOffset, bytes,
    } : undefined;
    if (previous?.value.id !== next?.value.id) changes.push({key,previous,next});
    if (changes.length) this.#commit(changes);
  }
  #templateKey(record) { return 'abilityEntries:'+record+':sourceEntry'; }
  #baseline(d) {
    const template = d.tableId === 'abilityEntries' && this.#pending.get(this.#templateKey(d.record));
    const at = template ? template.sourceOffset+d.field.offset : d.offset;
    return rawValue(this.#rom.read(at,d.field.width),d.field);
  }
  #decode(field, raw) {
    if (field.kind === 'entity') return this.#entities.resolveStorage(field.entitySpace, raw);
    if (field.kind === 'boolean') return raw !== 0;
    return raw;
  }
  read(tableId, record, fieldId) {
    const descriptor = this.#field(tableId, record, fieldId);
    const pending = this.#pending.get(descriptor.key);
    if (pending) return structuredClone(pending.value);
    return this.#decode(descriptor.field, this.#baseline(descriptor));
  }
  #encode(field, value) {
    if (field.kind === 'entity') {
      if (!value || value.type !== 'entity-reference' || typeof value.id !== 'string') throw new ComposerError('entity.referenceRequired');
      const entity = this.#entities.get(value.id);
      if (entity.storage?.space !== field.entitySpace) throw new ComposerError('entity.incompatibleStorageSpace');
      if (this.#entityStates.get(value.id)?.status !== 'verified') throw new ComposerError('entity.implementationNotVerified', { id: value.id });
      value = entity.storage.value;
    } else if (field.kind === 'boolean') {
      if (typeof value !== 'boolean') throw new ComposerError('field.booleanRequired');
      value = value ? 1 : 0;
    }
    const bits = field.bitLength ?? field.width * 8;
    const minimum = field.signed ? -(2 ** (bits - 1)) : 0;
    const maximum = field.signed ? 2 ** (bits - 1) - 1 : 2 ** bits - 1;
    if (!Number.isSafeInteger(value) || value < minimum || value > maximum ||
        (value !== 0 && field.minimumNonzero !== undefined && value < field.minimumNonzero) ||
        (field.minimum !== undefined && value < field.minimum) || (field.maximum !== undefined && value > field.maximum)) {
      throw new ComposerError('field.outOfRange', { field: field.id, minimum, maximum, value });
    }
    return value;
  }
  async prepareEntity(id) { return this.#inspect(id); }
  enumerateEntities(kind) {
    return this.#entities.enumerate(kind).map(entity => this.#describeLocales(entity));
  }
  #displayEntityName(entity,locale) {
    const value = entity.storage?.value;
    const fallback = entity.locales[locale].name;
    if (value === undefined || value === 0) return fallback;
    const group = { ability:3, 'unit-type':1, 'inventory-item':11,
      'command-set':2, 'unit-name':0, 'battle-status':12 }[entity.kind];
    let message = group === undefined ? null : group * 1000 + value;
    if (['help-message','template-name'].includes(entity.kind)) message = value;
    if (entity.kind === 'equipment-effect') message = 18116 + value;
    if (entity.kind === 'unit-template') {
      const names = this.#rom.systemTables()[0];
      message = new BinaryReader(this.#rom.read(names.offset + value*28 + 16,2)).u16(0);
    }
    if (message === null || !this.messageCharset) return fallback;
    const name = this.#skillMessage(message % 1000,Math.floor(message / 1000)).text;
    return name && name !== '-' ? name : fallback;
  }
  #retailAbilityContext(id,locale) {
    const entity = 'ability.message-'+(3000+id);
    const fallback = this.#entities.get(entity).locales[locale].name;
    if (!this.#retailSource) return {id,entity,name:fallback,description:''};
    return {id,entity,name:this.#displayEntityName(this.#entities.get(entity),locale),
      description:this.#skillMessage(id,31).text};
  }
  #describeLocales(entity) {
    for (const locale of ['zh-Hans','en']) {
      const translation = entity.locales[locale];
      translation.name = this.#displayEntityName(entity,locale);
      const parts = this.#analysisParts(translation.description,locale);
      translation.descriptionParts = parts;
      translation.description = parts.map(part => part.text).join('');
    }
    return entity;
  }
  entity(id) {
    const state = this.#entityStates.get(id);
    if (!state) throw new ComposerError('entity.implementationNotInspected', { id });
    return { ...this.#describeLocales(this.#entities.get(id)), implementationState: structuredClone(state) };
  }
  #skillMessage(index, group) {
    const id = `message:0:${group}:${index}`;
    if (!this.messageCharset) return {id,text:'',runs:[],error:'text.charsetSourceMismatch'};
    try {
      let tokens = this.#messages.get(id)?.tokens;
      if (!tokens) {
        if (!this.#skillMessageGroups.has(group)) this.#skillMessageGroups.set(group,this.#rom.messageGroup(group));
        this.#skillMessageCodec ??= this.#messageCodec();
        tokens = this.#skillMessageCodec.decode(this.#skillMessageGroups.get(group).record(index).payload,id,
          {replaceUnknownGlyphs:true});
      }
      const runs = [];
      let text = '';
      for (const token of tokens) {
        if (token.kind === 'terminator' || token.id === 'end') break;
        if (token.kind === 'text' || token.id === 'line-break') {
          const display = token.kind === 'text' ? token.text : '\n';
          runs.push({kind:'text',text:display});
          text += display;
        }
        if (['name-marker','named-glyph','unknown-glyph'].includes(token.kind)) {
          runs.push({kind:'glyph',code:token.code,id:token.id});
        }
        if (token.id === 'sprite') runs.push({kind:'glyph',code:0xcb00+token.parameter});
      }
      return {id,text:text.trim(),runs,error:null};
    } catch (error) {
      if (!(error instanceof ComposerError)) throw error;
      return {id,text:'',runs:[],error:error.code};
    }
  }
  /** Original skill wording from the currently loaded ROM, independent of interface language. */
  abilityText(index) {
    return {language:messageProfileLanguage(this.messageCharset, this.#rom.messageProfileExtension),
      name:this.#skillMessage(index,3), description:this.#skillMessage(index,31)};
  }
  entityPreview(id, locale = 'zh-Hans') {
    const entity = this.entity(id);
    const {kind, storage} = entity;
    const translation = entity.locales[locale];
    let name = translation.name, description = translation.description;
    let type = kind, romText;
    if (kind === 'ability') {
      const index = storage.value;
      type = index >= 851 ? 'passive-ability' : index >= 822 ? 'reaction-ability' : 'active-ability';
      const original = this.#retailAbilityContext(index,locale);
      description = original.description || description;
      romText = this.abilityText(index);
      if (locale === romText.language) {
        name = romText.name.text || name;
        description = romText.description.text.replace(/\n/gu, locale === 'en' ? ' ' : '') || description;
      }
    }
    return {id, name, description, type, value:storage?.value,
      verified:entity.implementationState.status === 'verified', ...(romText ? {romText} : {})};
  }
  set(tableId, record, fieldId, value) {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    const descriptor = this.#field(tableId, record, fieldId), { field, key } = descriptor;
    if (field.readOnly) throw new ComposerError('field.readOnly');
    if (!field.guardEntities.every(id => this.#entityStates.get(id)?.status === 'verified')) {
      throw new ComposerError('field.implementationNotVerified', { fieldId });
    }
    const raw = this.#encode(field, value);
    const originalRaw = this.#baseline(descriptor);
    this.#decode(field, originalRaw);
    const previous = this.#pending.get(key);
    const next = raw === originalRaw ? undefined : { descriptor, value: structuredClone(value), raw };
    if (JSON.stringify(previous?.value) === JSON.stringify(next?.value)) return;
    this.#commit([{key,previous,next}]);
  }
  #applyChanges(changes, side) {
    for (const change of changes) {
      const entry = change[side];
      const target = change.message ? this.#messages : this.#pending;
      if (entry) target.set(change.key,entry);
      else target.delete(change.key);
    }
  }
  #commit(changes) {
    this.#applyChanges(changes,'next');
    this.#undo.push(changes);
    this.#redo = [];
  }
  undo() {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    const action = this.#undo.pop(); if (!action) return false;
    this.#applyChanges(action,'previous');
    this.#redo.push(action); return true;
  }
  redo() {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    const action = this.#redo.pop(); if (!action) return false;
    this.#applyChanges(action,'next');
    this.#undo.push(action); return true;
  }
  changes() {
    const templates = [], fields = [];
    for (const edit of this.#pending.values()) {
      const d = edit.descriptor;
      if (edit.kind === 'entry-template') {
        templates.push({table:d.tableId,record:d.record,operation:'copy-source-entry',source:structuredClone(edit.value)});
      } else {
        fields.push({table:d.tableId,record:d.record,field:d.field.id,original:this.#decode(d.field,this.#baseline(d)),
          value:structuredClone(edit.value),encodedValue:edit.raw,evidence:structuredClone(d.field.evidence)});
      }
    }
    return [...templates,...fields];
  }
  exportProject() {
    return { schema: 'ffta2-us-composer.project/1', source: this.#rom.identity, changes: this.changes(),
      ...(this.#messages.size ? {messageProject:this.#messageProject(structuredClone([...this.#messages.values()]))} : {}) };
  }
  applyProject(project) {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    if (project?.schema !== 'ffta2-us-composer.project/1' || project.source?.sha256 !== this.identity.sha256 ||
        !Array.isArray(project.changes)) throw new ComposerError('project.sourceOrSchemaMismatch');
    const previous = { pending: new Map(this.#pending), messages:new Map(this.#messages), undo: [...this.#undo], redo: [...this.#redo] };
    try {
      if (project.messageProject) {
        compileMessageProject(this.#rom,project.messageProject);
        for (const edit of project.messageProject.edits) {
          this.setMessageText(edit.id,edit.tokens.filter(t => t.kind === 'text').map(t => t.text));
          if (JSON.stringify(this.readMessage(edit.id)) !== JSON.stringify(edit)) throw new ComposerError('text.messageStructureMismatch',{id:edit.id});
        }
      }
      for (const change of project.changes) {
        if (change.operation === 'copy-source-entry') {
          if (change.table !== 'abilityEntries' || [...this.#pending.values()].some(
            edit => edit.descriptor.tableId===change.table && edit.descriptor.record===change.record)) {
            throw new ComposerError('project.originalValueMismatch', {record:change.record});
          }
          this.copyCommandEntry(change.record,change.source);
          continue;
        }
        if (JSON.stringify(this.read(change.table, change.record, change.field)) !== JSON.stringify(change.original)) {
          throw new ComposerError('project.originalValueMismatch', { field: change.field });
        }
        this.set(change.table, change.record, change.field, change.value);
      }
    } catch (error) {
      this.#pending = previous.pending; this.#messages = previous.messages; this.#undo = previous.undo; this.#redo = previous.redo;
      throw error;
    }
  }
  #patches() {
    const patches = new Map(), protectedRanges = this.#rom.protectedRanges();
    for (const edit of this.#pending.values()) {
      if (edit.kind !== 'entry-template') continue;
      const offset = edit.descriptor.offset;
      if (protectedRanges.some(r=>offset<r.offset+r.size && r.offset<offset+edit.bytes.length)) {
        throw new ComposerError('export.executableOrMetadataOverlap',{offset});
      }
      for (const [i,value] of edit.bytes.entries()) patches.set(offset+i,value);
    }
    for (const edit of this.#pending.values()) {
      if (edit.kind === 'entry-template') continue;
      const {descriptor:d,raw} = edit;
      const field = d.field, bit = BigInt(field.bitOffset ?? 0), bits = BigInt(field.bitLength ?? field.width * 8);
      let original = 0n;
      for (let i = 0; i < field.width; i++) original |= BigInt(patches.get(d.offset + i) ?? this.#rom.read(d.offset + i, 1)[0]) << BigInt(8 * i);
      const mask = ((1n << bits) - 1n) << bit;
      const encoded = (original & ~mask) | ((BigInt(raw) & ((1n << bits) - 1n)) << bit);
      for (let i = 0; i < field.width; i++) {
        const offset = d.offset + i;
        if (protectedRanges.some(r => offset >= r.offset && offset < r.offset + r.size)) throw new ComposerError('export.executableOrMetadataOverlap', { offset });
        patches.set(offset, Number((encoded >> BigInt(8 * i)) & 255n));
      }
    }
    // The row renderer subtracts one from the group number of an active slot.
    // Validate the final pair after both fields have had a chance to change.
    for (const {descriptor:d} of this.#pending.values()) {
      if (d.tableId !== 'bazaarGroups') continue;
      const slot = Number(d.field.id.split('.')[1]);
      const start = d.block.offset + d.record*d.schema.stride + 4 + slot*4;
      const bytes = this.#rom.read(start,3);
      const product = (patches.get(start) ?? bytes[0]) | ((patches.get(start+1) ?? bytes[1]) << 8);
      const indicator = patches.get(start+2) ?? bytes[2];
      if (product && (indicator < 1 || indicator > 5)) {
        throw new ComposerError('export.invalidBazaarIndicator',{record:d.record,slot,product,indicator});
      }
    }
    return patches;
  }
  exportComposition() {
    return {schema:'ffta2-us-composer.composition/1', source:this.identity.sha256, numeric:this.exportProject()};
  }
  async replayComposition(project) {
    if (project?.schema !== 'ffta2-us-composer.composition/1' || project.source !== this.identity.sha256) {
      throw new ComposerError('project.sourceOrSchemaMismatch');
    }
    if (project.messagePadding && !project.messageProject) throw new ComposerError('text.invalidPaddingProject');
    const replay = new RomDocument(this.#rom,this.#schemas,this.#entities,this.#castAnalysis,this.#activeRomExtensions);
    await replay.#prepare();
    replay.applyProject(project.numeric);
    return replay.exportCandidate({messageProject:project.messageProject,
      menuProject:project.menuProject,messagePadding:project.messagePadding});
  }
  async exportCandidate({messageProject,menuProject,messagePadding} = {}) {
    if (this.#frozen) throw new ComposerError('transaction.exportInProgress');
    this.#frozen = true;
    try {
      const patches = this.#patches(), candidate = this.#rom.read(0, this.#rom.size);
      if (this.#messages.size) {
        if (messageProject !== undefined) throw new ComposerError('text.conflictingMessageProjects');
        messageProject = this.#messageProject([...this.#messages.values()]);
      }
      const messages = messageProject===undefined ? null : compileMessageProject(this.#rom,messageProject);
      const messageRegions = messages ? prepareMessagePatches(this.#rom,messages.records,patches,messagePadding) : [];
      const menuRegion = menuProject === undefined ? null : await prepareMenuArtwork(this.#rom,menuProject,patches);
      for (const [offset, value] of patches) candidate[offset] = value;
      const byteCheck = this.#rom.verifyCandidate(candidate, patches), targetHash = await sha256(candidate);
      const targetIdentity = { ...this.#rom.identity, id: `composed.${targetHash}`, sha256: targetHash };
      const extension = this.#rom.messageProfileExtension;
      const reread = await NativeRom.open(candidate, { acceptedIdentities: [targetIdentity],
        messageProfiles: extension ? [extension] : [] });
      verifyMessageResources(reread,menuRegion ? [...messageRegions,menuRegion] : messageRegions);
      const eventLayouts = new Map();
      for (const edit of this.#pending.values()) {
        const {descriptor:d,raw} = edit;
        const block = d.schema.resourcePath ? reread.resource(d.schema.resourcePath) : reread.systemTables()[d.schema.tableId];
        if (d.schema.layout) {
          const layout = d.schema.layout;
          if (!eventLayouts.has(layout)) eventLayouts.set(layout, reread.eventRows(layout));
          const eventRows = eventLayouts.get(layout);
          if (eventRows[d.record]?.offset + d.field.offset !== d.offset) throw new ComposerError('export.relocatedFixedTable');
        }
        if (block.offset !== d.block.offset || block.size !== d.block.size) throw new ComposerError('export.relocatedFixedTable');
        if (edit.kind === 'entry-template') {
          const bytes = reread.read(d.offset,d.schema.stride);
          if (bytes.some((v,i)=>v!==patches.get(d.offset+i))) throw new ComposerError('export.recordReadbackMismatch');
          continue;
        }
        if (rawValue(reread.read(d.offset, d.field.width), d.field) !== raw) throw new ComposerError('export.recordReadbackMismatch');
      }
      return { bytes: candidate, identity: targetIdentity, receipt: { schema: 'ffta2-us-composer.change-receipt/1',
        source: this.#rom.identity, target: targetIdentity, changes: this.changes(), byteCheck,
        ...(menuRegion && {menuArtwork:{path:menuRegion.path,edits:menuProject.edits.length}}),
        ...(messages ? {textLayout:messages.layout,messageResources:messageRegions.map(r=>r.path)} : {}),
        protectedContainers: this.#rom.protectedRanges(), verification: 'SDK data-only byte allowlist and record readback; independent verifier required' } };
    } finally { this.#frozen = false; }
  }
}
