import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MessageCodec } from '../packages/sdk/src/index.mjs';
import { createCatalog } from '../packages/web/chs/catalog.mjs';

test('the Pages character table decodes its own western, wide and named glyphs', () => {
  const [profile] = createCatalog().messageProfiles;
  assert.equal(profile.glyphs.length, 3137);
  const bytes = Uint8Array.of(0x8e, 0xb4, 0x98, 0xa0, 0);
  assert.deepEqual(new MessageCodec(profile).decode(bytes), [
    {kind:'text', text:'ー驳'},
    {kind:'named-glyph', id:'\\small2\\', code:0xa0},
    {kind:'terminator'},
  ]);
  assert.deepEqual(new MessageCodec('usa-retail').decode(Uint8Array.of(0x8e, 0xa0, 0)), [
    {kind:'text', text:'—²'},
    {kind:'terminator'},
  ]);
});
