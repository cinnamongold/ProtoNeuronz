import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync('index.html','utf8')
const worker=JSON.parse(html.split('WORKER=')[1].split(';\nlet worker')[0])
await new Function('self','postMessage','assert',worker+`
return (async()=>{
 const ask=text=>integrate(text)
 const teach=async text=>assert.equal((await ask('learn logic: '+text)).kind,'teaching')
 // Rerun novel allocations with renamed entities and unrelated permissions.
 for(let i=0;i<24;i++){
  restoreLogic([])
  const nurse='nurse'+i, backup='backup'+i, team='team'+i, zone='zone'+i
  for(const text of [
   'member('+nurse+', '+team+')','trains('+team+', '+zone+')',
   'licensed('+nurse+')','scheduled('+nurse+', '+zone+')',
   'scheduled('+backup+', '+zone+')','licensed('+backup+')',
   'member(?person, ?team) & trains(?team, ?zone) -> qualified(?person, ?zone)',
   'qualified(?p, ?z) & licensed(?p) -> eligible(?p, ?z)',
   'eligible(?p, ?z) & scheduled(?p, ?z) -> covers(?p, ?z)',
   'covers(?p, ?z) & closed(?z) -> !covers(?p, ?z)'
  ])await teach(text)
  const goal='covers('+nurse+', '+zone+')'
  const result=await ask('prove: '+goal)
  assert.equal(result.kind,'inference')
  assert.match(result.text,/qualified/)
  assert.equal((await ask('prove: covers('+backup+', '+zone+')')).kind,'unknown')
  assert.equal((await ask('suppose: closed('+zone+') => '+goal)).kind,'conflict')
  const denial=await ask('suppose: !licensed('+nurse+') => '+goal)
  assert.equal(denial.kind,'unknown')
  assert.equal((await ask('prove: '+goal)).kind,'inference')
  assert.equal((await ask('forget logic: licensed('+nurse+')')).kind,'teaching')
  assert.equal((await ask('prove: '+goal)).kind,'unknown')
 }
 restoreLogic([])
 // Recursive custody with a cycle, unknown custody for a similarly named entity,
 // and a rule that requires one and the same location for both parties.
 for(const text of ['holds(alex, parcel)','hands_off(alex, bailey)','hands_off(bailey, coral)',
  'hands_off(coral, alex)','holds(?p, ?item) & hands_off(?p, ?q) -> holds(?q, ?item)',
  'site(coral, depot)','site(devon, wharf)','site(?p, ?place) & site(?q, ?place) -> colocated(?p, ?q)'])await teach(text)
 assert.equal((await ask('prove: holds(coral, parcel)')).kind,'inference')
 assert.equal((await ask('prove: holds(cora, parcel)')).kind,'unknown')
 assert.equal((await ask('prove: colocated(coral, devon)')).kind,'unknown')
 assert.equal((await ask('suppose: site(devon, depot) => colocated(coral, devon)')).kind,'inference')
 assert.equal((await ask('learn logic: holds(?a, parcel) -> holds(?nobody, parcel)')).kind,'unknown')
 const saved=nativeSnapshot();restoreLogic(null);resetNative(saved)
 assert.equal((await ask('prove: holds(coral, parcel)')).kind,'inference')
 assert.equal((await ask('prove: colocated(coral, devon)')).kind,'unknown')
 await ask('a lantern is above a table')
 await teach('above(?item, table) -> elevated(?item)')
 assert.equal((await ask('prove: elevated(lantern)')).kind,'inference')
 console.log('24 staffing scenarios plus recursive custody, conflicts, counterfactuals, persistence and chat-to-rule transfer passed')
})()`)({},()=>{},assert)
