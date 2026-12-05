import { unzipSync } from 'fflate';
import { ComposerError } from './binary.mjs';

/** Extract one NDS member. The document checks its native layout and code bindings. */
export function unpackRomInput(bytes, filename, identities) {
  if (!(bytes instanceof Uint8Array)) throw new ComposerError('binary.expectedBytes');
  const zipSignature = bytes[0] === 0x50 && bytes[1] === 0x4b &&
    ((bytes[2] === 3 && bytes[3] === 4) || (bytes[2] === 5 && bytes[3] === 6));
  if (!zipSignature && !/\.zip$/iu.test(filename)) return {bytes, name:filename};
  if (bytes.length < 22) throw new ComposerError('zip.invalid');
  const members = [];
  try {
    unzipSync(bytes, {filter(entry) {
      const parts = entry.name.split(/[\\/]/u);
      if (/\.nds$/iu.test(parts.at(-1)) && !parts.at(-1).startsWith('._') && !parts.includes('__MACOSX')) members.push(entry);
      return false;
    }});
    if (!members.length) throw new ComposerError('zip.noRom');
    if (members.length !== 1) throw new ComposerError('zip.multipleRoms');
    const [rom] = members;
    if (rom.originalSize < 0x200 || rom.originalSize > 0x20000000) throw new ComposerError('zip.romSizeOutsideBounds');
    if (identities && !identities.some(identity => identity.size === rom.originalSize)) throw new ComposerError('rom.unregisteredIdentity');
    const files = unzipSync(bytes, {filter: entry => entry.name === rom.name});
    return {bytes:files[rom.name], name:rom.name};
  } catch (error) {
    if (error instanceof ComposerError) throw error;
    throw new ComposerError('zip.invalid');
  }
}
