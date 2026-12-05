# FFTA2 US Composer

[English](README.md) · 简体中文

[在线打开](https://ffta-decomp.github.io/ffta2-us-composer/) · [下载离线版与 SDK](https://github.com/ffta-decomp/ffta2-us-composer/releases/latest)

FFTA2 美版 A6FE rev0 的离线 ROM 数据编辑器和 TypeScript SDK。作者 **BHE（@hitsmaxft）**，采用 [GNU GPLv3](LICENSE)。

- 浏览和编辑已建模的职业、主动与被动技能、物品、事件单位和任务文本。
- 界面、字段说明和技能分析默认使用英文，右上角可切换简体中文。游戏名称和原有说明按载入的 ROM 显示。
- 按原生 ARM、overlay 和脚本指纹核验字段及回调。实现不同时，相应说明标记为待核。
- 从本地载入 NDS 或包含一份 NDS 的 ZIP，默认只读。开启编辑后可撤销、保存工程，或导出包含 NDS 的 ZIP。

GitHub Pages 在线版自动识别美版汉化 1.0.9 Clean 和 Plus r2，按 V4.1 字表显示中文游戏文本，识别 Plus r2 增强菜单，并支持编辑兼容的游戏数据。这两个版本的中文文本目前仅供查看。[BHE 汉化字表](https://github.com/ffta-decomp/FFTA2-US-CHS/tree/814c22488a1ebac904649cffec2bf281f2094dcc/charset/v4.1)

## 构建和运行

```sh
npm ci
npm run build
npm test
npm run test:types
```

双击 `dist/ffta2-us-composer.html`，选择你自己的 ROM。运行 `npm run build:pages` 可生成 GitHub Pages 版 `dist/pages/index.html`。载入、分析和导出均在浏览器本地完成。美版原生字表支持文本编辑。其他 ROM 的字表、函数指纹和字段配置可由各自项目提供。[ROM 扩展接口](packages/sdk/ROM-EXTENSIONS.zh-Hans.md)

可以把自己的美版原版 ROM 路径传给 `npm run test:types -- /path/to/retail.nds`，验证 SDK 包的 TypeScript 调用和原版编辑回读。[SDK 安装与调用](packages/sdk/README.zh-Hans.md)

请在报告、文档或使用代码的项目中署名 **FFTA2 US Composer（BHE / @hitsmaxft）** 并引用来源。[协作规则](AGENTS.md) · [问题反馈](https://github.com/ffta-decomp/ffta2-us-composer/issues)
