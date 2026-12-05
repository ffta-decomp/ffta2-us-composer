import { questIndex, questPayload, questPattern, questBlock, readQuestRecord } from './quest-text.mjs';
import { ComposerError } from './binary.mjs';
import { MessageFont } from './message-font.mjs';
import { MessageCodec } from './message-codec.mjs';
import { canWriteMessageProfile } from './message-profile.mjs';
import { exportMessageCandidate } from './message-archive.mjs';

export function messageCharset(rom) {
  const profile = rom.identity.textProfile;
  if (!profile) throw new ComposerError('text.charsetSourceMismatch',{source:rom.identity.sha256});
  return profile;
}

/** Resolve a stable message ID against the authenticated source and chosen character table. */
export function readEditableMessage(rom,id) {
  const profile=messageCharset(rom);
  const match=/^(message|event):0:(0|[1-9]\d*):(0|[1-9]\d*)$/.exec(id);
  const quest = questPattern.exec(id);
  if (!match && !quest) throw new ComposerError('text.invalidMessageId',{id});
  let row;
  if (quest) {
    const block = questBlock(rom.indexedBlocks(questIndex,questPayload),Number(quest[1]));
    row = readQuestRecord(rom.read(block.offset,block.size));
  } else row = rom.messageGroup(Number(match[2]),match[1]).record(Number(match[3]));
  return {id,tokens:new MessageCodec(rom.messageProfileExtension ?? profile).decode(row.payload,id),segments:row.segments,reserved:row.reserved};
}

/** Authenticate the Unicode recipe before rebuilding the source ROM's native records. */
export function compileMessageProject(rom,project) {
  if (project?.schema!=='ffta2-us-composer.message-project/1' || project.source!==rom.identity.sha256 ||
      !Array.isArray(project.edits)) throw new ComposerError('text.invalidMessageProject');
  if (messageCharset(rom)!==project.charset) {
    throw new ComposerError('text.charsetSourceMismatch',{source:project.source,profile:project.charset});
  }
  if (!canWriteMessageProfile(project.charset)) throw new ComposerError('text.charsetReadOnly',{profile:project.charset});
  const codec = new MessageCodec(project.charset);
  const font = new MessageFont(rom,codec.profile);
  const records = project.edits.map(edit=>codec.encodeRecord(edit));
  const layout = records.map(({id,payload})=>({id,lines:font.measure(payload,id)}));
  return {records,layout};
}

export async function exportMessageProject(rom,project) {
  const {records,layout} = compileMessageProject(rom,project);
  const candidate = await exportMessageCandidate(rom,records);
  candidate.receipt.textLayout = layout;
  return candidate;
}
