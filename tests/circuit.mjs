import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=readFileSync('index.html','utf8')
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(h.match(/WASM='([^']+)'/)[1],'base64'))
const w=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
assert.ok(w.includes(readFileSync('src/circuit.js','utf8')))
new Function('self','postMessage','engine','assert',w+`
e=engine;e.init(9182,768)
for(let k=0;k<608;k++)e.grow()
const dv=new DataView(e.memory.buffer,e.state_ptr(),e.state_size())
for(let i=0;i<e.count();i++){
 const off=44+i*24+8,before=feat()
 dv.setFloat32(off,1,true)
 const changed=feat().findIndex((v,j)=>v!==before[j])
 dv.setFloat32(off,0,true)
 assert.equal(changed,cellFunction(i).channel)
 assert.equal(cellFunction(i).inhibitory,!!e.cell_type(i))
}
const seen=new Set()
for(let k=0;k<250;k++){
 const word='probe'+k
 e.stimulate(hash(word),1)
 const got=[]
 for(let i=0;i<e.count();i++){
  const off=44+i*24+16
  if(dv.getFloat32(off,true)){got.push(i);seen.add(i)}
  dv.setFloat32(off,0,true)
 }
 assert.deepEqual(got,[...new Set(stimulusCells(word))].sort((a,b)=>a-b))
}
assert.equal(seen.size,96)
console.log('Verified all '+e.count()+' feature assignments and 250 input patterns')
`)({},()=>{},engine,assert)
