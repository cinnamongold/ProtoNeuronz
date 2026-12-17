import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const h=readFileSync('index.html','utf8')
const w=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
await new Function('self','postMessage','assert',w+`
return (async()=>{
 const run=text=>integrate(text)
 externalNotes=[{title:'Spin',query:'spin',extract:'An unrelated source about spin.',id:8}]
 for(const [name,move,face] of [['pebble','back flip','laugh'],['cloud','front flip','cry'],['dawn','spin','smile']]){
  assert.equal((await run('When I say “'+name+'” do a '+move+' and begin '+(face==='smile'?'smiling':face+'ing'))).kind,'teaching')
  assert.deepEqual((await run(name)).motion,[move==='front flip'?'flip':move.replace(' ',''),face])
  assert.ok((await run('How are you feeling?')).text.includes(expressions.get(face)))
  assert.match((await run('That’s not what I wanted you to do.')).text,new RegExp(name+' →'))
  assert.equal((await run('Change it to hop then nod')).kind,'teaching')
  assert.deepEqual((await run(name)).motion,['jump','nod'])
  assert.equal((await run('When I say '+name+', spin then teleport')).kind,'unknown')
  assert.deepEqual((await run(name)).motion,['jump','nod'])
 }
 await run('fog causes delays')
 await run('delays cause cancellations')
 await run('cancellations make me feel angry')
 await run('fog makes me feel calm')
 await run('fog makes Ada feel excited')
 const r=await run('How might I feel if fog happens?')
 assert.match(r.text,/angry/)
 assert.match(r.text,/calm/)
 assert.doesNotMatch(r.text,/excited/)
 assert.match((await run('How might Ada feel about fog?')).text,/excited/)
 assert.equal((await run('How might Alex feel about fog?')).kind,'unknown')
 await run('fog does not make me feel calm')
 assert.equal((await run('How might I feel about fog?')).kind,'conflict')
 for(let i=0;i<20;i++){
  restoreLogic([]);conversationFocus=null
  const a='rai'+i,b='sam'+i,c='io'+i
  await run('If someone holds a permit, then they can drive the van.')
  await run('If someone trains a pilot, then they can lead the crew.')
  await run('If someone owns a radio, then they can call dispatch.')
  await run(a+' holds a permit and trains a pilot.')
  await run(b+' owns a radio and holds a permit.')
  const query='Assign '+a+', '+b+' and '+c+' to drive the van, call dispatch and lead the crew, one each.'
  assert.equal((await run(query)).kind,'unknown')
  await run(c+' owns a radio.')
  const result=await run(query)
  assert.equal(result.kind,'inference',result.text)
  const answer=result.text.toLowerCase()
  assert.ok(answer.includes(b+' can drive')&&answer.includes(c+' can call')&&answer.includes(a+' can lead'),answer)
  await run(a+' does not train a pilot.')
  assert.equal((await run(query)).kind,'unknown')
 }
 console.log('20 assignment trials passed before, after and with disputed evidence')
 console.log('Expression plans, corrections, incomplete steps, mixed feelings and conflicting reports passed')
})()`)({},()=>{},assert)
