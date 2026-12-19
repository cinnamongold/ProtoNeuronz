import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=readFileSync('index.html','utf8')
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(h.match(/WASM='([^']+)'/)[1],'base64'))
const worker=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
await new Function('self','postMessage','engine','assert',worker+`
return (async()=>{
 e=engine;e.init(371,512);ready=true;cap=512;rng=371;foundation.develop();save=()=>{}
 const ask=async text=>{
  const size=chat.length
  await self.onmessage({data:{type:'input',text}})
  assert.equal(chat.length,size+2,text)
  return chat.at(-1)
 }
 for(const q of ['hi','ok','bye','oh','whats. up','are you listening','you are stupid']){
  const turn=await ask(q)
  assert.equal(turn.kind,'gap',turn.text)
 }
 await ask('teach: hi => incoming transmission')
 assert.equal((await ask('hi')).kind,'gap')
 await ask('teach: hi => open channel')
 const first=await ask('hi')
 assert.equal(first.kind,'suggested')
 assert.ok(!['incoming transmission','open channel'].includes(first.text))
 await ask('hello=hi')
 await ask('yo=hello')
 const second=await ask('yo')
 assert.equal(second.kind,'suggested')
 assert.notEqual(second.text,first.text)
 await ask('teach: welcome ivy => glad to see ivy!')
 assert.equal((await ask('welcome neo')).kind,'gap')
 await ask('teach: welcome zora => glad to see zora!')
 const result=await ask('welcome neo')
 assert.equal(result.text,'glad to see neo!')
 assert.equal(result.kind,'analogy')
 await ask('teach: welcome neo => special case')
 assert.equal((await ask('welcome neo')).kind,'gap')
 await ask('a sail is a fabric')
 assert.match((await ask('sail')).text,/fabric/)
 const state=snapshot()
 restore(state)
 assert.equal((await ask('yo')).kind,'gap')
 assert.equal((await ask('welcome ivy')).kind,'gap')
 await ask('teach: hello => different answer')
 assert.equal((await integrate('yo')).origin,'suggested')
 assert.equal(nativeTurns,0)
 console.log('Empty state, taught replies, synonyms, analogies and reload passed')
})()`)({},()=>{},engine,assert)

