# FFTA2 US Composer

FFTA2 美版 A6FE rev0 的离线 ROM 数据编辑器和 TypeScript SDK。作者 **BHE（@hitsmaxft）**，采用 [GNU GPLv3](LICENSE)。

- 浏览和编辑已建模的职业、主动与被动技能、物品、事件单位和任务文本。
- 从载入的 ROM 读取游戏名称与说明。中文和英文界面都可查看字段说明和技能分析。
- 按原生 ARM、overlay 和脚本指纹核验字段及回调。实现不同时，相应说明标记为待核。
- 从本地载入 NDS 或包含一份 NDS 的 ZIP，默认只读。开启编辑后可撤销、保存工程，或导出包含 NDS 的 ZIP。

## 构建和运行

```sh
npm ci
npm run build
npm test
npm run test:types
```

双击 `dist/ffta2-us-composer.html`，选择你自己的 ROM。载入、分析和导出均在浏览器本地完成。美版原生字表支持文本编辑。其他 ROM 的字表、函数指纹和字段配置可由各自项目提供。[ROM 扩展接口](packages/sdk/ROM-EXTENSIONS.md)

可以把自己的美版原版 ROM 路径传给 `npm run test:types -- /path/to/retail.nds`，验证 SDK 包的 TypeScript 调用和原版编辑回读。[SDK 安装与调用](packages/sdk/README.md)

请在报告、文档或使用代码的项目中署名 **FFTA2 US Composer（BHE / @hitsmaxft）** 并引用来源。[协作规则](AGENTS.md) · [问题反馈](https://github.com/ffta-decomp/ffta2-us-composer/issues)
