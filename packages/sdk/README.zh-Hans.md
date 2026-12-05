# FFTA2 US Composer SDK

[English](README.md) · 简体中文

这是独立的 ESM 包。运行时代码是 JavaScript，包入口包含 TypeScript 声明。使用 TypeScript 5.7 或更新版本，并用 `NodeNext` 或 `Bundler` 模块解析。

版权所有 © BHE，采用 GNU GPL 第 3 版。使用源码或分析结论时，请署名 **FFTA2 US Composer（BHE / @hitsmaxft）**，注明版本及引用的文件或 API。可复现缺陷和改进建议请提交到主仓库。[GPLv3](LICENSE) · [源码](https://github.com/ffta-decomp/ffta2-us-composer) · [问题反馈](https://github.com/ffta-decomp/ffta2-us-composer/issues)

从 [GitHub Releases](https://github.com/ffta-decomp/ffta2-us-composer/releases/latest) 下载 SDK，或在 Composer 仓库生成本地包。

```sh
mkdir -p dist
npm pack ./packages/sdk --pack-destination dist
```

在调用方项目中安装生成的包。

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
  const analysis = doc.abilityAnalysis(244, 'zh-Hans');
  const { bytes: editedRom, receipt } = await doc.exportCandidate();
  return { editedRom, receipt, text, analysis };
}
```

数值字段接受 `number`，开关接受 `boolean`，枚举字段接受 `entityRef(id)`。当输入来自外部配置，需要运行时决定表名和字段名时，可用 `RomDocument.open<FieldMap>(...)` 配合 `doc.tables()` 检查字段类型及实现状态。

在 Composer 目录运行 `npm run test:types`，验证打包后的包入口、严格 TypeScript 检查。额外传入自己的美版原版 ROM 路径可验证编辑回读。目录字段变化后运行 `node tools/generate-sdk-field-types.mjs` 更新字段声明。

SDK 默认生成英文说明。传入 `zh-Hans` 可生成简体中文说明。游戏文本按 ROM 字表解码。[ROM 扩展接口](ROM-EXTENSIONS.zh-Hans.md)
