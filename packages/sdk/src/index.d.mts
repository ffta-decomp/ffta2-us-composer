import type { RetailFieldMap } from './retail-fields.mjs';
export type { RetailFieldMap } from './retail-fields.mjs';

export type Locale = 'zh-Hans' | 'en';
type BuiltinMessageProfile = 'usa-retail';
export type MessageProfile = BuiltinMessageProfile | (string & {});
export type WritableMessageProfile = 'usa-retail';
export type MessageFamily = 'message' | 'event';
export type Evidence = Readonly<Record<string, unknown>>;
export type VerificationStatus = 'verified' | 'modified';
export type Cpu = 'arm9' | 'arm7';
export type OwnedBytes = Uint8Array<ArrayBuffer>;

export class ComposerError extends Error {
  constructor(code: string, details?: Record<string, unknown>);
  code: string;
  details: Record<string, unknown>;
}

export interface ByteCheck { readonly changedBytes: number; readonly unchangedBytes: number }
export class BinaryReader {
  constructor(bytes: Uint8Array);
  readonly length: number;
  require(offset: number, length: number): void;
  u8(offset: number): number;
  u16(offset: number): number;
  u32(offset: number): number;
  copy(offset: number, length: number): OwnedBytes;
  ascii(offset: number, length: number): string;
  verifyCandidate(candidate: Uint8Array, expectedChanges: ReadonlyMap<number, number>): ByteCheck;
}
export function sha256(bytes: Uint8Array): Promise<string>;
export function nativePathHash(path: string): number;

export interface RomIdentity {
  id: string;
  gameCode: string;
  revision: number;
  size: number;
  sha256: string;
  executableStorage: Readonly<Record<Cpu, 'uncompressed'>>;
  textProfile?: MessageProfile | null;
}
export interface MessageProfileExtension {
  id: string;
  language: Locale;
  labels?: Readonly<Record<Locale, string>>;
  fingerprints: readonly (readonly string[])[];
  matchesRom?: (rom: NativeRom) => boolean | Promise<boolean>;
  glyphs?: readonly (readonly [number, string])[];
  markers?: readonly number[];
}
export interface OpenRomOptions {
  acceptedIdentities?: readonly RomIdentity[];
  messageProfiles?: readonly MessageProfileExtension[];
}
export type LoadedRomIdentity = RomIdentity & { textProfile: MessageProfile | null };
export const RETAIL_US_REV0: Readonly<RomIdentity>;
export interface RomRange { readonly offset: number; readonly size: number }
export interface RomFile extends RomRange { readonly path: string; readonly fileId: number }
export interface RomResource extends RomRange {
  readonly path: string;
  readonly source: { readonly container: 'master/pc.bin'; readonly index: 'master/pc.idx'; readonly bucket: number };
}
export interface IndexedBlock extends RomRange {
  readonly id: number;
  readonly flags: number;
  readonly relativeOffset: number;
  readonly indexTail: number;
  readonly path: string;
}
export interface ProtectedRange extends RomRange { readonly kind: string; readonly overlayId?: number }
export interface CodeAddress {
  cpu: Cpu;
  ramAddress: number;
  size: number;
  overlayId?: number | null;
  segment?: 'main' | 'autoload';
}
export interface CodeLocation {
  readonly cpu: Cpu;
  readonly overlayId: number | null;
  readonly romOffset: number;
  readonly size: number;
  readonly ramAddress: number;
}
export type EventLayout = 'event-headers' | 'event-unit-templates';
export interface EventLocation { pair: number; row: number }
export class NativeRom {
  private constructor();
  static open(bytes: Uint8Array, options?: OpenRomOptions): Promise<NativeRom>;
  static openCompatible(bytes: Uint8Array, options?: Pick<OpenRomOptions, 'messageProfiles'>): Promise<NativeRom>;
  readonly messageProfileExtension: MessageProfileExtension | undefined;
  readonly identity: LoadedRomIdentity;
  readonly size: number;
  file(path: string): RomFile;
  files(): RomFile[];
  read(offset: number, length: number): OwnedBytes;
  resource(path: string): RomResource;
  readResource(path: string): OwnedBytes;
  messageGroup(block: number, family?: MessageFamily): MessageGroup;
  indexedBlocks(indexPath: string, payloadPath: string): IndexedBlock[];
  eventRows(layout: EventLayout): (EventLocation & { offset: number })[];
  systemTables(): IndexedBlock[];
  verifyCandidate(candidate: Uint8Array, expectedChanges: ReadonlyMap<number, number>): ByteCheck;
  protectedRanges(): ProtectedRange[];
  locateCode(address: CodeAddress): CodeLocation;
}
export function unpackRomInput(bytes: Uint8Array, filename: string, identities?: readonly Pick<RomIdentity, 'size'>[]):
  { bytes: Uint8Array; name: string };

export interface EntityReference<Id extends string = string> { readonly type: 'entity-reference'; readonly id: Id }
export function entityRef<Id extends string>(id: Id): EntityReference<Id>;

export type AnalysisPart = { kind: 'text'; text: string } | { kind: 'entity'; id: string; text: string };
export interface EntityText { name: string; description: string }
export interface EntityStorage { space: string; value: number }
interface FingerprintBinding { sha256: string; namespace?: string; symbol?: string }
export type ImplementationBinding = FingerprintBinding & (
  | (CodeAddress & { kind?: 'native-code' })
  | { kind: 'script-entry'; resourcePath: string; functionId: number; compatibleSha256?: readonly string[] }
  | { kind: 'script-missing-entry'; resourcePath: string; functionId: number }
  | { kind: 'script-parameter-layout'; resourcePath: string; int32Operands: readonly number[] }
  | { kind: 'script-program' | 'resource-file'; resourcePath: string }
  | { kind: 'system-table-range'; tableId: number; offset: number; size: number }
);
export interface EntityDefinition {
  id: string;
  kind: string;
  locales: Readonly<Record<Locale, EntityText>>;
  storage?: EntityStorage;
  replaces?: true;
  evidence: readonly Evidence[];
  implementation: readonly ImplementationBinding[];
}
export type ImplementationLocation = CodeLocation | RomResource | { romOffset: number; size: number; tableId: number };
export type ImplementationCheck = { namespace?: string; symbol?: string } & (
  | { expected: string; actual: string; matches: boolean; location: ImplementationLocation }
  | { matches: false; reason: string }
);
export interface ImplementationState {
  readonly id: string;
  readonly status: VerificationStatus;
  readonly checks: ImplementationCheck[];
}
export type DescribedEntity = Omit<EntityDefinition, 'locales'> & {
  locales: Record<Locale, EntityText & { descriptionParts: AnalysisPart[] }>;
};
export type InspectedEntity = DescribedEntity & { implementationState: ImplementationState };
export class EntityRegistry {
  register(definition: EntityDefinition): void;
  get(id: string): EntityDefinition;
  enumerate(kind?: string): EntityDefinition[];
  withVerifiedExtensions(definitions: readonly EntityDefinition[], rom: NativeRom): Promise<EntityRegistry>;
  inspectImplementation(id: string, rom: NativeRom): Promise<ImplementationState>;
  resolveStorage(space: string, value: number): EntityReference;
}

export type FieldValue = number | boolean | EntityReference;
export type FieldMap = Record<string, Record<string, FieldValue>>;
interface FieldMetadata {
  id: string;
  offset: number;
  width: 1 | 2 | 4;
  bitOffset?: number;
  bitLength?: number;
  readOnly?: boolean;
  locales: Readonly<Record<Locale, EntityText>>;
  guardEntities: readonly string[];
  evidence: readonly Evidence[];
}
export type FieldDefinition = FieldMetadata & (
  | { kind: 'number'; signed?: boolean; minimum?: number; minimumNonzero?: number; maximum?: number }
  | { kind: 'boolean' }
  | { kind: 'entity'; entitySpace: string }
);
export type SchemaDefinition = {
  id: string;
  stride: number;
  recordEntity?: { space: string; first: number };
  fields: readonly FieldDefinition[];
} & (
  | { tableId: number; recordCount?: number }
  | { resourcePath: string; recordCount: 1 }
  | { resourcePath: 'system/rom/entrydata.pak'; layout: EventLayout }
);
export class SchemaRegistry<Fields extends FieldMap = FieldMap> {
  private readonly fieldTypes: Fields;
  register(definition: SchemaDefinition): void;
  get(id: string): SchemaDefinition;
  enumerate(): SchemaDefinition[];
}
export interface RetailCatalog {
  schemas: SchemaRegistry<RetailFieldMap>;
  entities: EntityRegistry;
  extensions: EntityDefinition[];
  coverage: Readonly<{
    status: 'partial-audited-definitions';
    numericFields: number;
    targetRuleEntities: number;
    remaining: string[];
  }>;
}
export function createRetailCatalog(): RetailCatalog;

export interface ScriptInstruction {
  offset: number; opcode: number; length: number; required: number;
  targets: number[]; nativeId: number | null;
}
export class ScriptProgram {
  constructor(bytes: Uint8Array);
  readonly header: Readonly<{ count: number; globals: number; code: number; size: number; entry: number }>;
  functions(): { index: number; id: number; offset: number; greater: number; lesser: number }[];
  instructions(): ScriptInstruction[];
  missingFingerprint(id: number): Promise<string>;
  fingerprint(id: number): Promise<Readonly<{
    id: number; sha256: string; instructionCount: number; nativeIds: readonly number[];
  }>>;
}

export type RetailNameDomain = 'jobs' | 'abilities' | 'items';
export interface RetailName { id: number; messageId: number; name: string; offset: number; byteLength: number; lines: number }
export class RetailEntityNames {
  constructor(rom: NativeRom);
  get(domain: RetailNameDomain, id: number): Readonly<RetailName>;
  list(domain: RetailNameDomain): Readonly<RetailName>[];
}

export interface MessageRecordData { payload: Uint8Array; segments: number; reserved: number }
export interface MessageRecord extends MessageRecordData {
  payload: OwnedBytes; index: number; offset: number; byteCount: number;
}
export interface EncodedMessageEdit { id: string; payload: Uint8Array; segments?: number; reserved?: number }
export class MessageGroup {
  constructor(bytes: Uint8Array);
  readonly count: number;
  record(index: number): MessageRecord;
  isCanonicallyPacked(alignment?: number): boolean;
  rebuild(edits: readonly (Omit<EncodedMessageEdit, 'id'> & { index: number })[], alignment?: number): OwnedBytes;
}
export type MessageControlId =
  | 'line-break' | 'end' | 'variable-2' | 'end-page' | 'variable-4' | 'variable-5' | 'variable-6'
  | 'default-option' | 'end-option' | 'variable-9' | 'variable-a' | 'sprite' | 'variable-c'
  | 'variable-d' | 'variable-e' | 'variable-f';
export type WritableMessageToken =
  | { kind: 'text'; text: string }
  | { kind: 'named-glyph'; id: string; code?: number }
  | { kind: 'control'; id: MessageControlId; parameter: number }
  | { kind: 'unknown-control'; opcode: number; parameter: number }
  | { kind: 'terminator' };
export type MessageToken = WritableMessageToken | { kind: 'name-marker' | 'unknown-glyph'; code: number };
type StrictMessageToken<Profile> = WritableMessageToken | (Profile extends BuiltinMessageProfile
  ? never : { kind: 'name-marker'; code: number });
export interface EditableMessage<Tokens extends MessageToken = MessageToken> {
  id: string; tokens: Tokens[]; segments: number; reserved: number;
}
export interface MessageProject {
  schema: 'ffta2-us-composer.message-project/1'; source: string;
  charset: WritableMessageProfile; edits: readonly EditableMessage<WritableMessageToken>[];
}
export class MessageCodec<Profile extends MessageProfile = MessageProfile> {
  constructor(profile: Profile | (MessageProfileExtension & { id: Profile }));
  readonly profile: Profile;
  static profiles(): MessageProfile[];
  decode(bytes: Uint8Array, messageId?: string, options?: { replaceUnknownGlyphs?: false }): StrictMessageToken<Profile>[];
  decode(bytes: Uint8Array, messageId: string | undefined, options: { replaceUnknownGlyphs?: boolean }): MessageToken[];
  encode(this: MessageCodec<WritableMessageProfile>, tokens: readonly WritableMessageToken[], messageId?: string): OwnedBytes;
  encodeRecord(this: MessageCodec<WritableMessageProfile>, edit: EditableMessage<WritableMessageToken>): EncodedMessageEdit;
}
export interface MessageLine {
  advance: number; inkRight: number; unresolved: { offset: number; opcode: number; parameter: number }[];
}
export interface MessageLayout { id: string; lines: MessageLine[] }
export class MessageFont {
  constructor(rom: NativeRom, profile: MessageProfile);
  glyph(index: number, messageId?: string): Readonly<{ advance: number; left: number | null; right: number | null }>;
  measure(bytes: Uint8Array, messageId?: string): MessageLine[];
}
export interface MessagePaddingProject {
  schema: 'ffta2-us-composer.message-padding/1'; source: string;
  groups: Readonly<Record<number, { beforeRecord: Readonly<Record<number, string>>; tail: string }>>;
}
export function rebuildMessageArchive(rom: NativeRom, edits: readonly EncodedMessageEdit[],
  options?: { retainCapacity?: boolean; family?: MessageFamily; padding?: MessagePaddingProject }):
  { index: Uint8Array; payload: Uint8Array; indexPath: string; payloadPath: string };
export function readEditableMessage(rom: NativeRom, id: string): EditableMessage;
export interface Candidate<Receipt> { bytes: OwnedBytes; identity: LoadedRomIdentity; receipt: Receipt }
export interface MessageCandidateReceipt {
  source: LoadedRomIdentity; target: LoadedRomIdentity; byteCheck: ByteCheck; resources: string[];
}
export function exportMessageCandidate(rom: NativeRom, edits: readonly EncodedMessageEdit[]): Promise<Candidate<MessageCandidateReceipt>>;
export function exportMessageProject(rom: NativeRom, project: MessageProject):
  Promise<Candidate<MessageCandidateReceipt & { textLayout: MessageLayout[] }>>;

export interface RetailAbilityContext { id: number; entity: string; name: string; description: string }
export type CallbackAnalysis = {
  name: string; id: string; raw: number; verified: boolean;
  conclusion: string | null; conclusionParts: AnalysisPart[]; evidence: Evidence[]; originalUsers: RetailAbilityContext[];
} | { raw: number; verified: false; unresolved: true; conclusion: null; evidence: Evidence[] };
export interface EffectSlotAnalysis {
  targetRule: CallbackAnalysis; hitRule: CallbackAnalysis; valueRule: CallbackAnalysis; operation: CallbackAnalysis;
}
export interface NumericAnalysis { name: string; value: number; verified: boolean }
export interface GeometryStages {
  selection: string; effect: string;
  flatDiamond?: { reach?: number; radius: number; includesCaster?: boolean; includesCenter: boolean };
}
export interface DescribedRule { kind: string; description: string }
export interface CastOption { entity: EntityReference; value: number; name: string }
export type CastInput = DescribedRule & (
  | { kind: 'race-choice'; options: CastOption[];
      menuGate: { requiresDefinedUnitType: boolean; excludedUnitFlags: number; excludedStatuses: string[] } }
  | { kind: 'gil-wager'; options: CastOption[];
      menuGate: { usesBalance: boolean; levelBasedUnitFlags: number; levelThresholds: number[] } }
  | { kind: 'throwable-item'; options: (CastOption & { matchesAny: number[] })[];
      partyInventory: { requiresSellable: boolean; usesUnequippedCount: boolean };
      enemyOrGuest: { tableId: number; firstRow: number; lastRow: number } }
);
export interface HpFraction { basis: 'current-hp' | 'max-hp'; percent: number }
export type CastRule = DescribedRule & { slot: number } & (
  | { kind: 'race-mismatch-returns-zero'; stage: 'hit' | 'value' }
  | { kind: 'hp-fraction-by-wager'; stage: 'value'; tiers: (HpFraction & { amount: number })[];
      fallback: HpFraction; minimum: number }
  | { kind: 'power-from-selected-weapon'; stage: 'value'; divisor: number; minimum: number; maximum: number }
);
export type CastCost = DescribedRule & {
  preview: boolean; beforeTargetResolution: boolean; excludedCasterFlags: number;
} & (
  | { kind: 'selected-gil' }
  | { kind: 'ability-inventory-item' | 'selected-inventory-item'; quantity: number; item: number | null }
);
export interface CastAnalysis {
  summary: string | null;
  input: CastInput | null;
  scope: (DescribedRule & { kind: 'battle-unit-positions'; includesCaster: boolean }) | null;
  rules: CastRule[];
  cost: CastCost | null;
  reaction: (DescribedRule & { kind: 'catch-thrown-item'; ability: EntityReference;
    hitException: number; creditsNonEnemyTarget: boolean }) | null;
  pending: { stage: string; reason: string; description: string }[];
  evidence: Evidence[];
  slotLabels?: string[];
}
export interface AbilityAnalysis {
  original: RetailAbilityContext;
  traversalVerified: boolean;
  geometry: {
    shape: CallbackAnalysis; parameter: CallbackAnalysis; range: NumericAnalysis;
    height: NumericAnalysis; stages: GeometryStages | null;
  };
  slots: EffectSlotAnalysis[];
  cast: CastAnalysis | null;
  powerParameter: number | null;
}
export type SkillTextRun = { kind: 'text'; text: string } | { kind: 'glyph'; code?: number; id?: string };
export interface SkillTextRecord { id: string; text: string; runs: SkillTextRun[]; error: string | null }
export interface SkillText { name: SkillTextRecord; description: SkillTextRecord; language: Locale | null }
export interface EntityPreview {
  id: string; name: string; description: string; type: string; value?: number;
  verified: boolean; romText?: SkillText;
}
export interface RecordAddress { tableId: string; index: number }
export interface RecordIdentity {
  id: string; name: string; alias?: string; context?: string; pair?: number; row?: number;
  filter?: { value: number; label: string };
}
export interface AbilityOverview extends EntityPreview { address: RecordAddress | null; baseCost: number | null }
export interface AbilitySource {
  ability: EntityReference; entries: EntityReference[];
  commandSets: { commandSet: EntityReference; firstEntry: EntityReference }[];
  teachingSlots: { item: EntityReference; slot: number; jobLabel: EntityReference }[];
}
export interface AbilityCommandEntry { index: number; record: number; ability: EntityReference }
export interface MessagePreview { index: number; preview: string; error?: string }
export interface TableSummary {
  id: string; count: number; fields: (FieldDefinition & { implementation: VerificationStatus })[];
}

export type ProjectChange =
  | { table: string; record: number; field: string; original: FieldValue; value: FieldValue; encodedValue: number;
      evidence: Evidence[]; operation?: never }
  | { table: 'abilityEntries'; record: number; operation: 'copy-source-entry'; source: EntityReference };
export interface RomProject {
  schema: 'ffta2-us-composer.project/1'; source: LoadedRomIdentity;
  changes: ProjectChange[]; messageProject?: MessageProject;
}
export interface MenuColor { red: number; green: number; blue: number; bit15: number }
export interface MenuTile { tile: number; flipX: boolean; flipY: boolean; bank: number }
export type MenuArtworkEdit =
  | { kind: 'pixel'; block: number; tile: number; x: number; y: number; before: number; after: number }
  | { kind: 'color'; block: number; index: number; before: MenuColor; after: MenuColor }
  | { kind: 'map'; block: number; x: number; y: number; before: MenuTile; after: MenuTile };
export interface MenuArtworkProject {
  schema: 'ffta2-us-composer.menu-project/1'; source: string; edits: readonly MenuArtworkEdit[];
}
export interface ExportOptions {
  messageProject?: MessageProject; menuProject?: MenuArtworkProject; messagePadding?: MessagePaddingProject;
}
export interface RomComposition extends ExportOptions {
  schema: 'ffta2-us-composer.composition/1'; source: string; numeric: RomProject;
}
export interface ChangeReceipt {
  schema: 'ffta2-us-composer.change-receipt/1';
  source: LoadedRomIdentity; target: LoadedRomIdentity; changes: ProjectChange[]; byteCheck: ByteCheck;
  menuArtwork?: { path: string; edits: number };
  textLayout?: MessageLayout[]; messageResources?: string[];
  protectedContainers: ProtectedRange[]; verification: string;
}

type TableName<Fields extends FieldMap> = keyof Fields & string;
type FieldName<Fields extends FieldMap, Table extends TableName<Fields>> = keyof Fields[Table] & string;
export interface TypedRecord<Fields extends Record<string, FieldValue>> {
  read<Key extends keyof Fields & string>(fieldId: Key): Fields[Key];
  set<Key extends keyof Fields & string>(fieldId: Key, value: NoInfer<Fields[Key]>): void;
}
export interface OpenDocumentOptions<Fields extends FieldMap = FieldMap> extends OpenRomOptions {
  schemas: SchemaRegistry<Fields>; entities: EntityRegistry; extensions?: readonly EntityDefinition[];
  romExtensions?: readonly RomExtension[];
}
type InspectedField = { raw: number | null; value: FieldValue | null; verified: boolean };
export interface CastAnalysisContext {
  index: number;
  menu: InspectedField;
  geometry: Record<'shape' | 'range' | 'parameter' | 'height', InspectedField> & { stages: GeometryStages | null };
  includeCaster: InspectedField;
  equipment: InspectedField;
  reflectable: InspectedField;
  traversalVerified: boolean;
  slots: EffectSlotAnalysis[];
  skipTileOccupant: InspectedField;
  stickyFingers: InspectedField;
  bypassReactions: InspectedField;
  isVerified(id: string): boolean;
  option(space: string, value: number): CastOption;
}
export interface RomExtension {
  schema: 'ffta2-us-composer.rom-extension/1';
  id: string;
  matchesRom(rom: NativeRom): boolean | Promise<boolean>;
  entities?: readonly EntityDefinition[];
  schemas?: readonly SchemaDefinition[];
  analyzeCast?(context: CastAnalysisContext, locale: Locale, base: CastAnalysis | null): CastAnalysis | null;
}
export class RomDocument<Fields extends FieldMap = FieldMap> {
  private constructor();
  static open<Fields extends FieldMap>(bytes: Uint8Array, options: OpenDocumentOptions<Fields>): Promise<RomDocument<Fields>>;
  readonly identity: LoadedRomIdentity;
  readonly activeRomExtensions: readonly string[];
  readonly hasUnverifiedImplementations: boolean;
  readonly dirtyCount: number;
  readonly messageCharset: MessageProfile | null;
  readonly messageCharsetLabels: Readonly<Record<Locale,string>> | null;
  readonly canEditMessages: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readRetailNames(): RetailEntityNames;
  messageGroups(family?: MessageFamily): { group: number; count: number }[];
  questPreviews(): MessagePreview[];
  messagePreviews(group: number, family?: MessageFamily): MessagePreview[];
  readMessage(id: string): EditableMessage;
  setMessageText(id: string, spans: readonly string[]): MessageLayout | undefined;
  tables(): (TableSummary & { id: TableName<Fields> })[];
  eventTemplateLocations(): EventLocation[];
  recordIdentity(table: TableName<Fields>, index: number, locale?: Locale): RecordIdentity;
  locateRecordIdentity(id: string): RecordAddress | null;
  abilityAnalysis(index: number, locale?: Locale, options?: { includeOriginalUsers?: boolean }): AbilityAnalysis;
  abilityOverview(entityId: string, locale?: Locale): AbilityOverview;
  recordEntity(table: TableName<Fields>, index: number): EntityReference;
  recordForEntity(id: string): RecordAddress | null;
  record<Table extends TableName<Fields>>(tableId: Table, record: number): TypedRecord<Fields[Table]>;
  commandSetEntries(group: number): AbilityCommandEntry[];
  abilitySources(): Map<string, AbilitySource>;
  copyCommandEntry(destination: number, sourceRef: EntityReference): void;
  read<Table extends TableName<Fields>, Key extends FieldName<Fields, Table>>(
    tableId: Table, record: number, fieldId: Key): Fields[Table][Key];
  set<Table extends TableName<Fields>, Key extends FieldName<Fields, Table>>(
    tableId: Table, record: number, fieldId: Key, value: NoInfer<Fields[Table][Key]>): void;
  prepareEntity(id: string): Promise<ImplementationState>;
  enumerateEntities(kind?: string): DescribedEntity[];
  entity(id: string): InspectedEntity;
  abilityText(index: number): SkillText;
  entityPreview(id: string, locale?: Locale): EntityPreview;
  undo(): boolean;
  redo(): boolean;
  changes(): ProjectChange[];
  exportProject(): RomProject;
  applyProject(project: RomProject): void;
  exportComposition(): RomComposition;
  replayComposition(project: RomComposition): Promise<Candidate<ChangeReceipt>>;
  exportCandidate(options?: ExportOptions): Promise<Candidate<ChangeReceipt>>;
}
