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
 const seed=async lines=>seedBatch({rows:lines.map(([q,a,prev=''])=>({q,a,prev}))})
 await ask('hi');await teach('hey, how was school?')
 await seed([['hi','hello, how was work?'],['hi','yo, what are you doing?'],['hi','hey, what are you reading?']])
 const seen=new Set(anchors.map(x=>signature(x.a)))
 let n=0
 for(let i=0;i<16;i++){
  const row=await ask('hi')
  console.log(row.kind,row.text,row.evidence)
  if(row.kind==='gap')break
  assert.equal(row.kind,'suggested')
  assert.ok(!seen.has(signature(row.text)))
  seen.add(signature(row.text));n++
  if(i===2){const backup=exportBrain();fresh();restore(validateIncoming(backup))}
 }
 assert.ok(n>=5)
 fresh()
 await seed([['zux','kav'],['mip','tav lok','zux']])
 const chained=await ask('zux')
 assert.equal(chained.kind,'suggested')
 assert.equal(chained.text,'kav, tav lok')
 assert.equal((await ask('zux')).kind,'gap')
 assert.equal((await ask('unrelated')).kind,'gap')
 fresh();addPair('wug','bli')
 assert.equal((await ask('wug')).kind,'gap')
 addPair('wug','tro')
 assert.equal((await ask('wug')).kind,'suggested')
 assert.ok((await ask('12 times 9')).text.includes('108'))
 console.log('passed')
}`)({},m=>reports.push(m),engine,assert,reports)
await run()
