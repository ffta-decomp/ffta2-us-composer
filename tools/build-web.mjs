import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const pages = args.length === 1 && args[0] === '--pages';
if (!pages && args.length && (args.length !== 2 || args[0] !== '--extension' || !args[1].endsWith('.mjs'))) {
  throw new Error('Usage: node tools/build-web.mjs [--pages | --extension PATH_TO_REPOSITORY_ENTRY.mjs]');
}
const extension = !pages && args.length ? resolve(args[1]) : null;
const catalog = extension ?? fileURLToPath(new URL(pages ? 'packages/web/chs/catalog.mjs' : 'packages/web/catalog.mjs', root));
const page = await readFile(new URL('packages/web/index.html', root), 'utf8');
const css = await readFile(new URL('packages/web/styles.css', root), 'utf8');
const composerLicense = await readFile(new URL('LICENSE', root), 'utf8');
const fflateLicense = await readFile(new URL('node_modules/fflate/LICENSE', root), 'utf8');
const escapeText = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const result = await build({
  entryPoints: [fileURLToPath(new URL('packages/web/app.mjs', root))],
  bundle: true, format: 'iife', platform: 'browser', target: 'es2022',
  minify: true, write: false, legalComments: 'inline', metafile: !extension,
  alias: {'#composer-catalog': catalog},
});
if (!extension) {
  const included = ['packages/sdk/src/', 'packages/web/', 'node_modules/fflate/'];
  for (const input of Object.keys(result.metafile.inputs)) {
    const path = relative(fileURLToPath(root), resolve(input)).split(sep).join('/');
    if (!included.some(prefix => path.startsWith(prefix))) {
      throw new Error(`Unexpected input in the default web build: ${input}`);
    }
  }
}
const output = extension ? pathToFileURL(resolve(dirname(extension),'dist') + '/') : new URL(pages ? 'dist/pages/' : 'dist/', root);
if (extension && output.href === new URL('dist/', root).href) throw new Error('Extension build requires its own output directory');
await mkdir(output, { recursive: true });
await writeFile(new URL(pages ? 'index.html' : 'ffta2-us-composer.html', output),
  page.replace('<!-- composer-license -->', () => escapeText(composerLicense))
    .replace('<!-- fflate-license -->', () => escapeText(fflateLicense))
    .replace('<!-- stylesheet -->', () => '<style>' + css + '</style>').replace('<!-- application -->', () => '<script>' +
    result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>'));
