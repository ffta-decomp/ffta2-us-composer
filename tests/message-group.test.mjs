import assert from 'node:assert/strict';
import test from 'node:test';
import { MessageGroup } from '../packages/sdk/src/message-group.mjs';

function source(secondOffset) {
  const raw = new Uint8Array(32);
  const view = new DataView(raw.buffer);
  view.setUint16(0,2,true);
  for (const [i,offset] of [22,secondOffset].entries()) {
    view.setUint32(2+10*i,2,true);
    view.setUint32(6+10*i,offset,true);
    raw.set([1,19],10+10*i);
    raw.set([44,0],offset);
  }
  return raw;
}

test('packed records grow, shrink and preserve metadata and no-op bytes',()=>{
  const raw = source(24), group = new MessageGroup(raw);
  assert.deepEqual(group.rebuild([]),raw);
  const edited = new MessageGroup(group.rebuild([{index:0,payload:new Uint8Array(20),segments:2}]));
  assert.equal(edited.record(0).segments,2);
  assert.equal(edited.record(0).reserved,19);
  assert.equal(edited.record(1).offset,42);
  assert.deepEqual(edited.record(1).payload,group.record(1).payload);
  assert.deepEqual(edited.rebuild([group.record(0)]),raw);
});

test('editing a shared message preserves the other reference and opaque group bytes',()=>{
  const raw=source(22);
  raw[30]=201;
  const group=new MessageGroup(raw);
  const next=group.rebuild([{index:0,payload:Uint8Array.of(99,0)}]);
  assert.equal(next[30],201);
  assert.equal(new MessageGroup(next).record(0).offset,32);
  assert.deepEqual(new MessageGroup(next).record(1),group.record(1));
  assert.throws(()=>group.rebuild([group.record(0),group.record(0)]),{code:'text.duplicateMessageEdit'});
  assert.throws(()=>group.rebuild([{...group.record(0),segments:256}]),{code:'text.invalidDirectoryByte'});
});

test('message payload length fits the native halfword supplied to the renderer',()=>{
  const group = new MessageGroup(source(24));
  assert.equal(new MessageGroup(group.rebuild([{index:0,payload:new Uint8Array(65535)}])).record(0).byteCount,65535);
  assert.throws(()=>group.rebuild([{index:0,payload:new Uint8Array(65536)}]),{code:'text.messageTooLong'});
});

test('fixed message padding occupies only gaps and rejects conflicting extents',async()=>{
  const {restoreMessagePadding} = await import('../packages/sdk/src/message-padding.mjs');
  const bytes=new Uint8Array(32), header=new DataView(bytes.buffer);
  header.setUint16(0,2,true);
  for (let i=0;i<2;i++) {
    header.setUint32(2+10*i,2,true);
    header.setUint32(6+10*i,22+2*i,true);
    bytes[22+2*i]=i+1;
  }
  const padding={beforeRecord:{1:'ffff'},tail:'01020304'};
  const output=restoreMessagePadding(bytes,bytes,padding);
  const group=new MessageGroup(output);
  assert.deepEqual([...group.record(0).payload],[1,0]);
  assert.deepEqual([...group.record(1).payload],[2,0]);
  assert.equal(group.record(1).offset,26);
  assert.deepEqual([...output.slice(28)],[1,2,3,4]);
  assert.throws(()=>restoreMessagePadding(bytes,bytes,{...padding,tail:'00'}),{code:'text.invalidPaddingExtent'});
  assert.throws(()=>restoreMessagePadding(bytes,bytes,{...padding,beforeRecord:{2:'ff'}}),{code:'text.invalidPaddingRecord'});
});
