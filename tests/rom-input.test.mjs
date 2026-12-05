import assert from 'node:assert/strict';
import test from 'node:test';
import { zipSync } from 'fflate';
import { unpackRomInput } from '../packages/sdk/src/rom-input.mjs';

const rom = new Uint8Array(0x200);
rom.set([0, 1, 2, 3]);
const identities = [{size:rom.length}];
const open = bytes => unpackRomInput(bytes, 'input.zip', identities);

test('extracts only the ROM from stored and deflated ZIPs', () => {
  for (const level of [0, 6]) {
    const result = open(zipSync({'sub/game.NDS':rom, 'notes.txt':rom, '__MACOSX/._game.NDS':rom}, {level}));
    assert.equal(result.name, 'sub/game.NDS');
    assert.deepEqual(result.bytes, rom);
  }
  assert.equal(unpackRomInput(rom, 'retail.nds', identities).bytes, rom);
  const variant = Uint8Array.from([...rom, 5, 6]);
  assert.deepEqual(unpackRomInput(zipSync({'mod.NDS':variant}), 'mod.zip').bytes, variant);
});
test('rejects ambiguous, incomplete and unsupported archives', () => {
  for (const [input, code] of [
    [new Uint8Array(4), 'zip.invalid'],
    [zipSync({}), 'zip.noRom'],
    [zipSync({'one.nds':rom, 'another.nds':rom}), 'zip.multipleRoms'],
    [zipSync({'game.nds':new Uint8Array(3)}), 'zip.romSizeOutsideBounds'],
    [zipSync({'game.nds':new Uint8Array(0x201)}), 'rom.unregisteredIdentity'],
  ]) assert.throws(() => open(input), error => error.code === code);
});
