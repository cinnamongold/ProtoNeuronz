import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=readFileSync('index.html','utf8')
const worker=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
const {instance:{exports:engine}}=await WebAssembly.instantiate(Buffer.from(h.match(/WASM='([^']+)'/)[1],'base64'))
await new Function('self','postMessage','engine','assert',worker+`
return (async()=>{
 e=engine;e.init(371,512);ready=true;cap=512;rng=371;save=()=>{};neuralEnabled=false
 const ask=async text=>{
  const n=chat.length
  await self.onmessage({data:{type:'input',text}})
  assert.equal(chat.length,n+2,text)
  return chat.at(-1).text
 }
 const prohibit=()=>{throw Error('Unexpected model inference or training')}
 const block=()=>{
  intentBrain.predict=prohibit
  foundation.decide=prohibit
  foundation.develop=prohibit
  native.generate=prohibit
  native.update=prohibit
 }
 block()
 assert.match(await ask('I collect glass beads'),/Why do you collect glass beads/)
 assert.match(await ask('Because they remind me of my sister.'),/you of your sister/)
 await ask('Mina collects glass beads because she enjoys the colors.')
 assert.match(await ask('What do we have in common?'),/both collect glass beads/)
 assert.doesNotMatch(await ask('Why does Mina collect glass beads?'),/sister/)
 assert.match(await ask('Why do I collect glass beads?'),/your sister/)
 await ask('Evan restores clocks. Naomi restores clocks. Inez mentors Evan.')
 assert.equal(await ask('Who mentors the person who restores clocks?'),'Inez mentors Evan. Evan restores clocks.')
 assert.match(await ask('How are Inez and Naomi connected?'),/Evan restores clocks.*Naomi restores clocks/)
 await ask('Actually, Evan restores engines.')
 assert.doesNotMatch(await ask('What does Evan restore?'),/clocks/)
 assert.ok(!dPath('inez','naomi'))
 await ask('Pia maps rivers. Pia charts rivers. Wes charts trails. Wes maps trails. Otto maps caverns.')
 assert.match(await ask('What does Otto chart?'),/Otto maps caverns.*chart\\?/)
 assert.ok(!discourse.some(r=>r.subject==='Otto'&&r.verb==='charts'))
 await ask('I compose songs because I enjoy harmonies.')
 await ask('I enjoy harmonies because they settle my nerves.')
 const linked=await ask('Why do I compose songs?')
 assert.match(linked,/settle your nerves/)
 assert.match(linked,/compose songs/)
 await ask('Actually, I enjoy harmonies because they surprise me.')
 assert.doesNotMatch(await ask('Why do I compose songs?'),/nerves/)
 assert.match(await ask('Why do I compose songs?'),/surprise you/)
 const s=snapshot()
 restore(s)
 block()
 assert.match(await ask('What does Evan restore?'),/engines/)
 assert.doesNotMatch(JSON.stringify(exportLog(false)),/caverns|glass beads|Evan/)
 assert.equal(language.pairs.length,0)
 assert.equal(nativeTurns,0)
 for(const [verb,a,b] of [['collect','shells','needles'],['repair','drones','boats'],['invent','puzzles','games'],['design','maps','mazes'],['zindle','flims','drass']]){
  resetDiscourse([])
  await ask('Lio '+verb+'s '+a+'. Lio '+verb+'s '+b+'.')
  const q=await ask('I '+verb+' '+b)
  assert.ok(q.includes('Do you also '+verb+' '+a+'?'),q)
  assert.equal(discourse.length,3)
  assert.ok((await ask('no')).includes("don't "+verb+' '+a))
  assert.ok((await ask('what do I '+verb+'?')).includes(b))
  assert.equal(discourse.length,4)
 }
 console.log('Conversation, cross-turn reasons, novel verbs, unsupported guesses, corrections, storage and redaction passed')
})()`)({},()=>{},engine,assert)
