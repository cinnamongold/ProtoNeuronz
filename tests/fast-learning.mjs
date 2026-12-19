import assert from 'node:assert/strict'
import fs from 'node:fs'
const html=fs.readFileSync('index.html','utf8')
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(html.match(/WASM='([^']+)'/)[1],'base64'))
const js=JSON.parse(html.split('WORKER=')[1].split(';\nlet worker')[0])
const reports=[]
const run=new Function('self','postMessage','engine','assert','reports',js+`
return async()=>{
 e=engine;fresh();rng=9182;e.init(rng,cap);ready=true;engineAvailable=true;neuralEnabled=false
 const saved=snapshot();delete saved.school;restore(saved)
 startFast({text:'one two three'})
 while(sprint)await new Promise(resolve=>setTimeout(resolve,20))
 const r=reports.at(-1)
 console.log(r)
 assert.equal(r.status,'Complete')
 assert.equal(r.words,r.total);assert.ok(r.last>r.first)
 assert.ok(r.changed>0&&r.ticks>0&&r.spikes>0)
 assert.equal(r.added,r.born*12)
 assert.equal(r.neurons,160+r.born);assert.equal(r.first,6);assert.ok(r.control>=0&&r.control<=36)
 assert.ok(e.validate())
 const backup=exportBrain(),n=e.count(),old=school.trials
 testMoves();assert.deepEqual(snapshot().state,Uint8Array.from(backup.snapshot.state))
 fresh();restore(validateIncoming(backup));assert.equal(school.trials,old);assert.equal(e.count(),n)
 startFast({text:''});sprint.stop=true
 while(sprint)await new Promise(resolve=>setTimeout(resolve,20))
 assert.equal(reports.at(-1).status,'Stopped')
}`)({},m=>{if(m.type==='sprint')reports.push(m.report)},engine,assert,reports)
await run()
