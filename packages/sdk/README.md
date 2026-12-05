# FFTA2 US Composer SDK

这是独立的 ESM 包。运行时代码是 JavaScript，包入口包含 TypeScript 声明。使用 TypeScript 5.7 或更新版本，并用 `NodeNext` 或 `Bundler` 模块解析。

Copyright © BHE. This package is licensed under GNU GPL version 3. Cite **FFTA2 US Composer (BHE / @hitsmaxft)** when using its code or analysis. Include the version and relevant file or API in the citation. Report bugs and actionable improvements through the main repository. [GPLv3](LICENSE) · [Source repository](https://github.com/ffta-decomp/ffta2-us-composer) · [Issues](https://github.com/ffta-decomp/ffta2-us-composer/issues)

在 Composer 目录生成 SDK 的本地包。

```sh
mkdir -p dist
npm pack ./packages/sdk --pack-destination dist
```

在调用方项目中安装生成的包。

```sh
npm install /path/to/ffta2-us-composer/dist/ffta2-us-composer-sdk-0.1.0.tgz
```

```ts
import { RomDocument, createRetailCatalog, unpackRomInput } from 'ffta2-us-composer-sdk';

export async function editRom(input: Uint8Array, filename: string) {
  const { bytes } = unpackRomInput(input, filename);
  const doc = await RomDocument.open(bytes, createRetailCatalog());

  const job = doc.record('jobs', 1);
  job.set('growth.hp', job.read('growth.hp') + 1);

  const text = doc.abilityText(244);
  const analysis = doc.abilityAnalysis(244, 'en');
  const { bytes: editedRom, receipt } = await doc.exportCandidate();
  return { editedRom, receipt, text, analysis };
}
```

数值字段接受 `number`，开关接受 `boolean`，枚举字段接受 `entityRef(id)`。当输入来自外部配置，需要运行时决定表名和字段名时，可用 `RomDocument.open<FieldMap>(...)` 配合 `doc.tables()` 检查字段类型及实现状态。

在 Composer 目录运行 `npm run test:types`，验证打包后的包入口、严格 TypeScript 检查。额外传入自己的美版原版 ROM 路径可验证编辑回读。目录字段变化后运行 `node tools/generate-sdk-field-types.mjs` 更新字段声明。
