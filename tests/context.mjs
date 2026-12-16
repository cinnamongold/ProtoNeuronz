import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=readFileSync('index.html','utf8')
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(h.match(/WASM='([^']+)'/)[1],'base64'))
const w=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
await new Function('self','postMessage','engine','assert',w+`
return (async()=>{
 e=engine;e.init(371,512);ready=true;cap=512;rng=371;foundation.develop();save=()=>{}
 async function ask(text){
  const n=chat.length
  await self.onmessage({data:{type:'input',text}})
  assert.equal(chat.length,n+2)
  return chat.at(-1).text
 }
 await ask('my name is Arlo')
 assert.equal(await ask('who am i?'),'Arlo')
 await ask('my rabbit is called Berry')
 await ask('Berry likes parsley')
 assert.match(await ask('what does my rabbit like?'),/parsley/)
 assert.match(await ask('what do you remember about Berry?'),/parsley/)
 assert.match(await ask('what did I just say?'),/remember about Berry/)
 await ask('actually, my rabbit is named Flint')
 assert.match(await ask("what's my rabbit's name?"),/flint/i)
 assert.doesNotMatch(await ask('what does my rabbit like?'),/parsley/)
 assert.match(await ask('what were we talking about?'),/Flint/)
 assert.match(await ask('whats 7 times 13?'),/^91 /)
 assert.match(await ask('how much is 57 divided by 3?'),/^19 /)
 await ask('one bag contains 16 beads')
 assert.match(await ask('what have you learned?'),/16 beads/)
 assert.match(await ask('?'),/16 beads/)
 const saved=snapshot();restore(saved)
 assert.match(await ask('who am i?'),/Arlo/)
 assert.match(await ask('what is my rabbit called?'),/flint/i)
 const count=activeFacts().length
 assert.equal(await ask('hi'),'Hey.')
 assert.equal(await ask('ok'),'Okay.')
 assert.equal(await ask('bye…?'),'See you.')
 assert.match(await ask('you are still not the brightest light in the shed'),/get wrong/)
 assert.match(await ask('we do not have what'),/unclear/)
 await ask('my favorite color is green')
 assert.match(await ask('why did you repeat what I said'),/echoed it back/)
 assert.equal(activeFacts().length,count+1)
 console.log('Context, correction, recovery, arithmetic and restore checks passed')
})()`)({},()=>{},engine,assert)
