import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const bin=Buffer.from(html.match(/WASM='([^']+)'/)[1],'base64');
const {instance:{exports:c}}=await WebAssembly.instantiate(bin);
const {instance:{exports:r}}=await WebAssembly.instantiate(readFileSync(new URL('../target/wasm32-unknown-unknown/release/protoneuron.wasm',import.meta.url)));
const bytes=e=>new Uint8Array(e.memory.buffer,e.state_ptr(),e.state_size());
const required=['init','count','ticks','total_spikes','births','pruned','dopamine','novelty','last_spikes','state_ptr','state_size','edge_count','edges_ptr','activity_ptr','cell_type','set_cap','reward','stimulate','grow','step','feature_ptr','validate'];
for(const k of required)assert.equal(typeof r[k],'function',k);
assert.equal(r.state_size(),c.state_size());
for(const engine of [c,r]){
 engine.init(12345,768);const size=engine.memory.buffer.byteLength;
 for(let i=0;i<250;i++){engine.stimulate(i,1.2);engine.grow();engine.step(64);engine.reward(i%2?.3:-.1);assert.equal(engine.validate(),1);}
 assert.ok(engine.count()>160);assert.ok(engine.total_spikes()>0);assert.equal(engine.memory.buffer.byteLength,size);
 const other=engine===c?r:c;other.init(1,256);bytes(other).set(bytes(engine));assert.equal(other.validate(),1);assert.deepEqual(bytes(other),bytes(engine));other.step(128);assert.equal(other.validate(),1);
}
console.log('Rust/C ABI, 32,000 combined stress steps and two-way save compatibility passed');
