import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'ffta2-sdk-types-'));
const install = join(work, 'node_modules', 'ffta2-us-composer-sdk');

try {
  const pack = JSON.parse(execFileSync('npm', ['pack', './packages/sdk', '--pack-destination', work, '--json'], {
    cwd:root, encoding:'utf8',
  }))[0];
  const publicFiles = new Set([
    'LICENSE', 'README.md', 'README.zh-Hans.md', 'ROM-EXTENSIONS.md', 'ROM-EXTENSIONS.zh-Hans.md', 'package.json',
  ]);
  assert.ok(pack.files.every(({path}) => path.startsWith('src/') || publicFiles.has(path)));
  assert.ok([...publicFiles].every(path => pack.files.some(file => file.path === path)));
  mkdirSync(install, {recursive:true});
  execFileSync('tar', ['-xzf', join(work, pack.filename), '-C', install, '--strip-components=1']);
  const metadata = JSON.parse(readFileSync(join(install, 'package.json'), 'utf8'));
  assert.equal(metadata.license, 'GPL-3.0-only');
  assert.deepEqual(readFileSync(join(install, 'LICENSE')), readFileSync(join(root, 'LICENSE')));
  // Supply the pinned runtime dependency from the workspace without a registry request.
  symlinkSync(join(root, 'node_modules', 'fflate'), join(work, 'node_modules', 'fflate'), 'junction');
  copyFileSync(join(root, 'acceptance', 'sdk-consumer.mts'), join(work, 'sdk-consumer.mts'));
  const compiler = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
  const flags = ['--strict', '--noUncheckedIndexedAccess', '--exactOptionalPropertyTypes', '--target', 'ES2022'];
  execFileSync(process.execPath, [compiler, ...flags, '--module', 'NodeNext', 'sdk-consumer.mts'], {cwd:work, stdio:'inherit'});
  execFileSync(process.execPath, [compiler, ...flags, '--module', 'ESNext', '--moduleResolution', 'Bundler',
    '--noEmit', 'sdk-consumer.mts'], {cwd:work, stdio:'inherit'});

  const consumer = await import(pathToFileURL(join(work, 'sdk-consumer.mjs')).href);
  const message = Uint8Array.of(2, 0);
  assert.deepEqual(consumer.roundTripRetailMessage(message), message);
  if (process.argv[2]) {
    const rom = readFileSync(process.argv[2]);
    const result = await consumer.changeSoldierGrowth(rom, 'usa-original.nds');
    assert.equal(result.receipt.changes[0].value, result.previous + 1);
    assert.equal(result.races.length, 7);
    assert.equal(result.blobSize, result.identity.size);
    assert.ok(result.receipt.byteCheck.changedBytes > 0);
  }
  console.log(process.argv[2] ? 'Packed SDK passes strict TypeScript and a retail ROM edit and export.' : 'Packed SDK passes strict TypeScript and message round-trip.');
} finally {
  rmSync(work, {recursive:true, force:true});
}
