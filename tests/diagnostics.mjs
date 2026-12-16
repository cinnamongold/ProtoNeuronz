import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=readFileSync('index.html','utf8')
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(h.match(/WASM='([^']+)'/)[1],'base64'))
const w=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
assert.ok(w.includes(readFileSync('src/diagnostics.js','utf8')))
await new Function('self','postMessage','engine','assert',w+`
return (async()=>{
 e=engine;e.init(371,512);ready=true;cap=512;rng=371;foundation.develop();save=()=>{}
 for(const text of ['my name is Zephyrhidden','who am i?','whats 8 times 9','greetings, friend','what is an unknown flurb?','?','1 crate = 12 boxes','what have you learned?'])await self.onmessage({data:{type:'input',text}})
 log('exception',{message:'Zephyrhidden',stack:'Zephyrhidden'})
 const safe=exportLog(false),full=exportLog(true)
 assert.doesNotMatch(JSON.stringify(safe),/zephyrhidden|privateData|flurb|crate|boxes/i)
 assert.match(JSON.stringify(full),/Zephyrhidden/)
 assert.equal(safe.diagnostics.retainedTurns,8)
 const turns=full.events.filter(x=>x.event==='turn_trace')
 for(const t of turns){
  assert.ok(full.events.some(l=>l.event==='stimulus'&&l.seq===t.turn))
  assert.ok(t.stages.length>0&&t.elapsedMs>=0)
  assert.ok(t.privateData.input&&t.privateData.reply)
 }
 assert.equal(turns[0].delta.facts,1)
 assert.equal(turns[1].privateData.reply,'Zephyrhidden')
 assert.match(turns[2].privateData.reply,/72/)
 assert.ok(turns[3].decision.classifier.alternatives.length>1)
 assert.ok(turns[4].flags.includes('unanswered'))
 assert.ok(turns[5].flags.includes('punctuation-only'))
 assert.equal(turns[6].delta.ratioRecords,1)
 console.log(safe.diagnostics)
})()`)({},()=>{},engine,assert)
