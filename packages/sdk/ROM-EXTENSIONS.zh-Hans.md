# ROM 扩展接口

[English](ROM-EXTENSIONS.md) · 简体中文

由改版 ROM 所属仓库维护 JavaScript 扩展模块。调用 `RomDocument.open` 时通过 `romExtensions` 加载，也可以在构建离线网页时传入该仓库的入口文件。SDK 和网页默认使用美版原版数据定义。

| 字段 | 用途 |
| --- | --- |
| `schema` | 固定为 `ffta2-us-composer.rom-extension/1` |
| `id` | 扩展的稳定 ID。匹配后可从 `document.activeRomExtensions` 查询。 |
| `matchesRom(rom)` | 必填。返回布尔值或其 Promise。可读取 ROM 资源及代码，并检查 ROM 尾部标记、overlay 或冻结版本的 SHA-256。 |
| `entities` | 新增或替换的枚举实体，附双语说明、证据和实现指纹。 |
| `schemas` | 新增或完整替换的数据表定义，以表 ID 字符串为键。字段校验和编码遵循 SDK 的常规规则。 |
| `analyzeCast(context, locale, base)` | 生成该改版的技能施放分析。使用分析结论前可查看各项的校验状态。 |

设置 `replaces: true` 的实体沿用原有 ID、类型、存储空间和数值。新增及替换实体均在实现指纹匹配后启用。无法识别的值保留为待核。效果说明以已校验的改版原生代码或脚本为依据。

新增字段依赖的扩展实体如果未通过实现校验，SDK 会省略该字段。同一 ID 已有字段定义时，SDK 沿用原定义，并核验它本身的条件。

通过 `messageProfiles` 提供字表。每个字表声明 ID、语言，以及可选的显示标签、字形替换和特殊标记。指纹依次检查字体图像、字宽表，再检查 `0x02084D58`、`0x02085318`、`0x0204ABC8`、`0x020845E8`、`0x0204CDF4` 和 `0x02085078` 的六个原生函数。指纹通过后，可选的 `matchesRom` 再校验该仓库定义的字库尾部标记。额外字表用于读取文本。

```js
import { createRetailCatalog, RomDocument } from 'ffta2-us-composer-sdk';
import { variant } from './my-rom-extension.mjs';

const document = await RomDocument.open(bytes, {
  ...createRetailCatalog(),
  romExtensions: [variant],
});
```

网页入口导出 `createCatalog()`，返回同样的配置。运行 `npm run build -- --extension /path/to/entry.mjs` 后，HTML 生成在入口旁的 `dist` 目录。
