# Repository-defined ROM extensions

English · [简体中文](ROM-EXTENSIONS.zh-Hans.md)

Extensions are JavaScript modules owned by the repository that defines the ROM variant. Supply them to `RomDocument.open` through `romExtensions` or build an offline app with an explicit repository entry. The default SDK and web build use the retail catalog.

| Field | Purpose |
| --- | --- |
| `schema` | `ffta2-us-composer.rom-extension/1` |
| `id` | Stable identifier returned through `document.activeRomExtensions` after a match |
| `matchesRom(rom)` | Required Boolean or Promise. Reads immutable ROM resources or code and may check a footer, overlay, or the SHA-256 of a frozen build |
| `entities` | New numeric selectors or replacements with localized descriptions, evidence, and implementation fingerprints |
| `schemas` | New table definitions or complete replacements of existing table schemas, keyed by table ID string. Field guards and encoding checks use the ordinary SDK rules |
| `analyzeCast(context, locale, base)` | Variant-specific composed analysis. Consult each claim's verification status before making a statement |

An entity with `replaces: true` retains the existing entity ID, kind, storage space, and numeric value. Both new and replacement entities are enabled only when their own implementation fingerprints match. Unrecognized values stay unresolved. Use the verified code or script of the modified handler to bind its description.

When a new field needs an extension entity whose implementation failed verification, the SDK omits that field. For a field with the same ID in the previous schema, the SDK retains the previous definition and checks its own guards.

Character tables may also be supplied through `messageProfiles`. Each profile declares an ID, language, optional display labels, glyph overrides and special markers. The optional `matchesRom` can inspect a repository-defined font footer. It runs after the declared fingerprints match. The fingerprint order is font image, width table, then the six native functions at `0x02084D58`, `0x02085318`, `0x0204ABC8`, `0x020845E8`, `0x0204CDF4`, and `0x02085078`. Additional profiles are read-only.

```js
import { createRetailCatalog, RomDocument } from 'ffta2-us-composer-sdk';
import { variant } from './my-rom-extension.mjs';

const document = await RomDocument.open(bytes, {
  ...createRetailCatalog(),
  romExtensions: [variant],
});
```

A web entry exports `createCatalog()`, which returns the same options. Run `npm run build -- --extension /path/to/entry.mjs` to write the HTML to a `dist` directory next to that entry.
