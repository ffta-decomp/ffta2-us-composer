import {
  ComposerError, MessageCodec, NativeRom, RomDocument, createRetailCatalog, entityRef, unpackRomInput,
  type AbilityAnalysis, type ChangeReceipt, type EntityReference, type FieldMap, type RomProject,
} from 'ffta2-us-composer-sdk';

export async function changeSoldierGrowth(input: Uint8Array, filename: string) {
  const {bytes} = unpackRomInput(input, filename);
  const document = await RomDocument.open(bytes, createRetailCatalog());
  const soldier = document.record('jobs', 1);
  const previous: number = soldier.read('growth.hp');
  soldier.set('growth.hp', previous + 1);
  const condition: EntityReference = document.read('abilities', 244, 'menu.condition');
  const includesCaster: boolean = document.read('abilities', 244, 'target.includeCaster');
  const analysis: AbilityAnalysis = document.abilityAnalysis(244, 'en');
  const races = analysis.cast?.input?.kind === 'race-choice' ? analysis.cast.input.options : [];
  const project: RomProject = document.exportProject();

  try {
    const result = await document.exportCandidate();
    const receipt: ChangeReceipt = result.receipt;
    const blob = new Blob([result.bytes]);
    const reopened = await NativeRom.open(result.bytes, {acceptedIdentities:[result.identity]});
    return {previous, condition, includesCaster, races, project, receipt, blobSize:blob.size, identity:reopened.identity};
  } catch (error) {
    if (error instanceof ComposerError && error.code === 'export.unexpectedSize') {
      throw new Error('Candidate has the wrong size', {cause:error});
    }
    throw error;
  }
}

export function roundTripRetailMessage(bytes: Uint8Array) {
  const codec = new MessageCodec('usa-retail');
  return codec.encode(codec.decode(bytes));
}

export async function dynamicRead(bytes: Uint8Array, table: string, field: string) {
  const document = await RomDocument.open<FieldMap>(bytes, createRetailCatalog());
  return document.read(table, 1, field);
}

export async function rejectedCalls(bytes: Uint8Array) {
  const document = await RomDocument.open(bytes, createRetailCatalog());
  // @ts-expect-error Retail field IDs are checked.
  document.record('jobs', 1).read('growth.HP');
  // @ts-expect-error Unknown table names are rejected.
  document.record('job', 1);
  // @ts-expect-error Numeric stats take numbers, not entity references.
  document.record('jobs', 1).set('growth.hp', entityRef('ability.message-3244'));
  // @ts-expect-error A flag takes a boolean.
  document.set('abilities', 244, 'target.includeCaster', 1);
  // @ts-expect-error Enum fields take stable entity references, not raw integers.
  document.set('abilities', 244, 'menu.condition', 0);
  // @ts-expect-error The current Chinese message profile is read-only.
  new MessageCodec('chinese-current').encode([{kind:'text',text:'Hello'}]);
}
