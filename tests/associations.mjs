import assert from 'node:assert/strict'
import fs from 'node:fs'
const html=fs.readFileSync('index.html','utf8')
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(html.match(/WASM='([^']+)'/)[1],'base64'))
const js=JSON.parse(html.split('WORKER=')[1].split(';\nlet worker')[0])
const reports=[]
const run=new Function('self','postMessage','engine','assert','reports',js+`
return async()=>{
 e=engine;fresh();rng=9182;e.init(rng,cap);ready=true;engineAvailable=true;neuralEnabled=false
 const ask=async text=>{await self.onmessage({data:{type:'input',text}});return chat.at(-1)}
 const teach=async(answer,scoped=false)=>correctBubble({at:chat.at(-1).at,promptAt:chat.at(-2).at,old:chat.at(-1).text,answer,scoped})
 assert.equal((await ask('whats up')).kind,'gap')
 await teach('first example')
 assert.equal(anchors.length,1)
 assert.ok(anchors[0].signal.some(x=>x>0))
 assert.equal((await ask('WHATS UP?')).text,'first example')
 await teach('replacement')
 assert.equal(anchors.length,1)
 const backup=exportBrain();fresh();restore(validateIncoming(backup))
 assert.equal((await ask('whats up')).text,'replacement')
 assert.equal((await ask('whats up today')).kind,'suggested')
 assert.notEqual((await ask('blue snow')).text,'replacement')
 await ask('which one');await teach('winter',true)
 await ask('red balloon');assert.notEqual((await ask('which one')).text,'winter')
 await ask('blue snow');assert.equal((await ask('which one')).text,'winter')
 await teach('global');assert.equal((await ask('which one')).text,'global')
 await ask('blue snow');assert.equal((await ask('which one')).text,'global')
 console.log('Reply associations passed')
}`)({},m=>reports.push(m),engine,assert,reports)
await run()
