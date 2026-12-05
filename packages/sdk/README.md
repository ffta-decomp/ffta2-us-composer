# FFTA2 US Composer SDK

English · [简体中文](README.zh-Hans.md)

An ESM package with a JavaScript runtime and TypeScript declarations. Use TypeScript 5.7 or later with `NodeNext` or `Bundler` module resolution.

Copyright © BHE. Licensed under GNU GPL version 3. Cite **FFTA2 US Composer (BHE / @hitsmaxft)** when using its code or analysis. Include the version and relevant file or API. Report reproducible bugs and suggested improvements in the main repository. [GPLv3](LICENSE) · [Source repository](https://github.com/ffta-decomp/ffta2-us-composer) · [Issues](https://github.com/ffta-decomp/ffta2-us-composer/issues)

Download the SDK from [GitHub Releases](https://github.com/ffta-decomp/ffta2-us-composer/releases/latest) or build the package in the Composer repository.

```sh
mkdir -p dist
npm pack ./packages/sdk --pack-destination dist
```

Install the tarball in your project.

```sh
npm install /path/to/ffta2-us-composer/dist/ffta2-us-composer-sdk-0.1.1.tgz
```

```ts
import { RomDocument, createRetailCatalog, unpackRomInput } from 'ffta2-us-composer-sdk';

export async function editRom(input: Uint8Array, filename: string) {
  const { bytes } = unpackRomInput(input, filename);
  const doc = await RomDocument.open(bytes, createRetailCatalog());

  const job = doc.record('jobs', 1);
  job.set('growth.hp', job.read('growth.hp') + 1);

  const text = doc.abilityText(244);
  const analysis = doc.abilityAnalysis(244);
  const { bytes: editedRom, receipt } = await doc.exportCandidate();
  return { editedRom, receipt, text, analysis };
}
```

Use `number` for numeric fields, `boolean` for switches and `entityRef(id)` for enumerated fields. When external configuration determines table and field names at runtime, use `RomDocument.open<FieldMap>(...)` with `doc.tables()` to inspect field types and implementation status.

Analysis uses English by default. Pass `zh-Hans` for Simplified Chinese. Game text is decoded using the ROM's character table. [ROM extensions](ROM-EXTENSIONS.md)

Run `npm run test:types` in the Composer repository to test the packed entry point with strict TypeScript. Pass a retail US ROM path to test editing and export. After changing catalog fields, regenerate the field declarations with `node tools/generate-sdk-field-types.mjs`.
