import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync('index.html','utf8')
const worker=JSON.parse(html.split('WORKER=')[1].split(';\nlet worker')[0])
await new Function('self','postMessage','assert',worker+`
return (async()=>{
 const run=text=>integrate(text)
 const requests=['would you kindly @ for me','hey can you @ for me','could you maybe @ now','would you be able to @ for me','any chance you could @ please']
 const mentions=['my friend wants to @','we watched him @','i only said the word @','she asked you to @ today','please do not ever @','you should not @ today','i just learned to @','please dont @','would you mind if i @']
 for(const pattern of [...requests,...mentions]){
  for(const step of ['nod','smile','jump']){
   const input=pattern.replace('@',step)
   const result=await run(input)
   assert.equal(!!result.motion,requests.includes(pattern),input+' => '+result.text)
   assert.notEqual(result.kind,'teaching',input)
  }
 }
 assert.equal(routines.size,0)
 assert.deepEqual((await run('jump, spin')).motion,['jump','spin'])
 assert.ok(!(await run('cloud mode nod')).motion)
 assert.equal(teachIntent(1),true)
 resetNative(nativeSnapshot())
 assert.deepEqual((await run('cloud mode smile')).motion,['smile'])
 assert.match((await run('cloud mode 17*19')).text,/323/)
 assert.deepEqual((await run('cloud mode jump')).motion,['jump'])
 assert.equal(teachIntent(0),true)
 resetNative(nativeSnapshot())
 assert.ok(!(await run('cloud mode blink')).motion)
 assert.ok(!(await run('please do not spin')).motion)
 assert.deepEqual((await run('spin')).motion,['spin'])
 console.log('42 request/mention probes plus cross-action and arithmetic transfer, correction and restore passed')
})()`)({},()=>{},assert)
