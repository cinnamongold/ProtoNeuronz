import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const h=readFileSync('index.html','utf8'),w=JSON.parse(h.split('WORKER=')[1].split(';\nlet worker')[0])
assert.ok(w.includes(readFileSync('src/transfer.js','utf8')))
const calls=[]
await new Function('self','postMessage','assert','fetch','calls',w+`
return (async()=>{
foundation.develop()
transfer('Each carton contains 6 jars')
assert.match(transfer('A jar holds 12 marbles').text,/72 marbles/)
assert.match(transfer('3 cartons to marbles').text,/216 marbles/)
for(let i=1;i<=80;i++){
 restoreMeasures()
 const a=i+1,b=i+7,n=i*2
 assert.equal(transfer('convert '+n+' zips to motes').kind,'unknown')
 transfer('1 zip = '+a+' blips')
 transfer('1 blip = '+b+' motes')
 assert.equal(transfer('convert '+n+' zips to motes').text.split(' → ')[1].split(' ')[0],String(n*a*b))
 assert.ok(transfer('how many zips in '+(n*a*b)+' motes?').text.includes('→ '+n+' '))
}
assert.match(transfer('what about 14094?').text,/→ 2 zips/);
transfer('1 zip = 2 blips')
assert.equal(transfer('1 zip to motes').kind,'conflict')
transfer('actually, 1 zip = 4 blips')
resetNative(nativeSnapshot())
assert.match(transfer('2 zips to blips').text,/→ 8 /)
await integrate('rain causes runoff')
assert.match((await integrate('runoff causes erosion')).text,/rain → runoff → erosion/)
assert.match((await integrate('can rain cause erosion?')).text,/rain → runoff → erosion/)
assert.equal((await integrate('could erosion cause rain?')).kind,'unknown')
researchAllowed=autoTopics=true
await integrate('what is my password?')
assert.equal(calls.length,0)
await integrate('what is photosynthesis?')
assert.equal(calls.length,1)
resetNative(nativeSnapshot())
assert.match((await integrate('explain photosynthesis')).text,/previously retrieved/i)
assert.match((await integrate('what is oxygen?')).text,/Mock extract mentions oxygen/)
assert.equal(calls.length,1)
console.log('80 forward, inverse and missing-path trials passed, plus conflict, correction, restore, causal and simulated research checks')
})()`)({},()=>{},assert,async u=>{calls.push(u);return new Response(JSON.stringify({query:{pages:[{pageid:1,title:'Photosynthesis',extract:'Mock extract mentions oxygen.'}]}}))},calls)
