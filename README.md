# FFTA2 US Composer

English · [简体中文](README.zh-Hans.md)

[Open the web editor](https://ffta-decomp.github.io/ffta2-us-composer/) · [Download the offline editor and SDK](https://github.com/ffta-decomp/ffta2-us-composer/releases/latest)

A browser-based ROM data editor and TypeScript SDK for the US release of Final Fantasy Tactics A2 (A6FE rev0). Created by **BHE (@hitsmaxft)** and licensed under [GNU GPLv3](LICENSE).

- Browse and edit supported job, active and passive ability, item, event unit, and quest text records.
- Interface labels, field descriptions, and ability analysis default to English. Switch to Simplified Chinese in the top bar. Game names and descriptions come from the loaded ROM.
- Check native ARM, overlay, and script fingerprints. Analysis identifies implementations that need further verification.
- Open an NDS file or a ZIP containing one NDS file. The editor starts in read-only mode. Enable editing to make changes, save a project, or export a ROM ZIP.

The editor loads, analyzes, and exports ROMs locally in your browser. The retail US character table supports text editing. Variant maintainers can supply character tables, implementation fingerprints, and field definitions. [ROM extensions](packages/sdk/ROM-EXTENSIONS.md)

## Build and test

```sh
npm ci
npm run build
npm test
npm run test:types
```

Open `dist/ffta2-us-composer.html` directly in your browser. To test the packed SDK with a retail ROM, run `npm run test:types -- /path/to/retail.nds`. [SDK installation and examples](packages/sdk/README.md)

Credit **FFTA2 US Composer (BHE / @hitsmaxft)** when using the code or analysis in a report or project. [Contribution guidelines](AGENTS.md) · [Report an issue](https://github.com/ffta-decomp/ffta2-us-composer/issues)
