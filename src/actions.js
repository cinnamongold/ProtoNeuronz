// Only user-authored requests can produce motion. Source text stays inert.
const motionWords=new Map(Object.entries({
 flip:'flip',backflip:'backflip',frontflip:'flip',somersault:'flip',roll:'roll',
 spin:'spin',twirl:'spin',rotate:'spin',jump:'jump',hop:'jump',bounce:'bounce',
 shake:'shake',wiggle:'shake',nod:'nod',bow:'bow',pulse:'pulse',blink:'blink'
}))
const allowedSteps=new Set(motionWords.values())
let routines=new Map(),lastMotion=null
function restoreRoutines(rows){
 lastMotion=null
 routines=new Map()
 if(!Array.isArray(rows))return
 for(const pair of rows.slice(0,64)){
  if(!Array.isArray(pair))continue
  const [name,steps]=pair
  if(typeof name==='string'&&/^[a-z][a-z0-9 -]{0,39}$/.test(name)&&Array.isArray(steps)&&steps.length&&steps.length<=12&&steps.every(s=>allowedSteps.has(s)))routines.set(name,steps.slice())
 }
}
function motionPlan(input){
 const steps=[]
 for(let part of input.split(/(?:,\s*(?:and )?(?:then )?| (?:and then|then|and) )/)){
  part=part.trim().replace(/^(?:do|perform|show me|make|try|use) /,'').replace(/^(?:a|an|the) /,'')
  const repeat=part.match(/ (twice|thrice|[1-9] times?)$/)
  const count=repeat?({twice:2,thrice:3}[repeat[1]]||parseInt(repeat[1])):1
  if(repeat)part=part.slice(0,repeat.index)
  const group=routines.get(part)||[motionWords.get(part)]
  if(!group[0]||steps.length+group.length*count>12)return null
  for(let i=0;i<count;i++)steps.push(...group)
 }
 return steps
}
function motionEvidence(n){return /\b(?:rotat\w*|jump\w*|movements?|motion|turns?|axis|spinning|revolv\w*)\b/i.test(n.extract)}
function actionTurn(raw){
 const text=clauseText(raw)
 const lesson=text.match(/^when i say ["“]?([a-z][a-z0-9 -]{0,39})["”]?, (.+)$/)||text.match(/^([a-z][a-z0-9 -]{0,39}) means (.+)$/)
 if(lesson){
  const name=lesson[1],steps=motionPlan(lesson[2])
  if(!steps)return null
  if(motionWords.has(name)||(!routines.has(name)&&routines.size>=64))return {kind:'unknown',text:'Choose a new name or forget an existing routine first.'}
  routines.set(name,steps)
  return {kind:'teaching',text:'I’ll remember “'+name+'” as '+steps.join(' → ')+'.',episodes:[raw]}
 }
 if(text.startsWith('forget ')&&routines.delete(text.slice(7)))return {kind:'correction',text:'I forgot that routine.'}
 if(/\b(?:test|testing|try out) (?:you|this|your abilities)\b/.test(text)&&/^(?:i |im |i'm |let's )/.test(text))
  return {kind:'conversation',text:'Go for it. You can teach me a new rule, change one of the facts, then see if my answer changes.'}
 if(lastMotion&&/^(?:bruh|seriously|really|that was bad|that was wrong)$/.test(text))
  return {kind:'conversation',text:'I used the icon to show '+lastMotion.join(' → ')+'. Were you looking for an explanation of the movement instead?'}
 const challenge=/\byou (?:don'?t know how to|can not|still can not|didn'?t) /.exec(text)
 const request=(challenge?text.slice(challenge.index+challenge[0].length):text)
  .replace(/^(?:now[, ]+)?(?:with|using|based on|given) (?:that|this|what you (?:found|learned|read))(?: information| knowledge| research)?[., ]+/,'')
  .replace(/^(?:now|ok|okay|so|please)[, ]+/,'')
  .replace(/^(?:(?:can|could|would|will) you|i (?:want|need) you to|i'd like you to|let's) /,'')
  .replace(/^please /,'').replace(/ please$/,'')
 const learning=request.match(/^(?:learn|figure out) how to (.+)$/)
 const target=learning?.[1]||request
 const repeat=/^(?:again|do (?:that|it)(?: again)?|repeat that|try again)$/.test(target)
 const steps=repeat?lastMotion:motionPlan(target)
 if(steps){
  lastMotion=steps
  const note=externalNotes.findLast(n=>motionEvidence(n)&&motionPlan(clauseText(n.query).replace(/^how to /,''))?.join()===steps.join())
  const source=note&&/\b(?:research|information|found|learned|read|using|based on)\b/.test(text)?
   '“'+note.title+'” describes '+note.extract.split(/(?<=[.!?])\s+/)[0].replace(/^[^.]{1,55}? (?:is|are) /i,'').slice(0,240)+'\nI can show the movement with my icon.\n':''
  const prefix=challenge?'I can animate it here. ':learning?'I already have those moves. ':repeat?'One more time. ':''
  return {kind:'tool',motion:steps,text:source+prefix+steps.join(' → '),episodes:source?[note.title,'https://en.wikipedia.org/?curid='+note.id,steps.join(' → ')]:[steps.join(' → ')]}
 }
 if(learning||challenge&&/^do /.test(target)||/^(?:do|perform) (?:a|an) [a-z-]+$/.test(target)){
  const name=target.replace(/^(?:do|perform) (?:a|an) /,'')
  return {kind:'unknown',text:'I don’t know how to perform “'+name+'”. You can teach me a sequence like “when I say '+name+', jump then spin”.'}
 }
 if(/^(?:what (?:moves|actions|routines) (?:do you know|can you do)|list (?:your )?(?:moves|routines))$/.test(text))
  return {kind:'grounded',text:[...allowedSteps,...routines.keys()].join(', ')+'. You can combine them with “then”.'}
}

// Rank retained sentences across topics. Require a content match for
// standalone questions and use the previous source only for explicit references.
function sourceFollowup(raw){
 if(!externalNotes.length)return null
 const q=clauseText(raw)
 if(!/^(?:and |so |how |what |why |where |when |who |which |does |is |are |can you explain |explain |tell me |summarize |using |based on )/.test(q))return null
 const terms=s=>[...new Set((s.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>2&&!/^(?:and|the|are|can|its|this|that|these|those|for|from|with|about|how|what|why|where|which|when|who|does|did|was|have|you|they|tell|more|give|explain|summarize|learned|found|read|research|information|using|based|source|article)$/.test(w)).map(unit))]
 const keys=terms(q)
 const previous=chat.slice(0,-1).findLast(m=>m.role==='organism')?.text||''
 const links=new Set([...previous.matchAll(/https:\/\/en\.wikipedia\.org\/\?curid=(\d+)/g)].map(m=>m[1]))
 const linked=/\b(?:it|its|their|that|this|they|those|them|the article|the source)\b/.test(q)
 let best=null
 for(const note of externalNotes.slice().reverse()){
  const title=terms(note.title+' '+note.query)
  const topic=keys.filter(k=>title.includes(k))
  if(!topic.length&&!(linked&&links.has(String(note.id))))continue
  for(const sentence of note.extract.split(/(?<=[.?!])\s+/)){
   const words=terms(sentence)
   const hits=keys.filter(k=>words.includes(k))
   if(!hits.length&&keys.length)continue
   const score=topic.length+hits.length+hits.filter(k=>!title.includes(k)).length*2
   if(!best||score>best.score)best={score,note,sentence}
  }
 }
 if(!best)return null
 const {note,sentence}=best
 const link='https://en.wikipedia.org/?curid='+note.id
 return {kind:'research',text:'From “'+note.title+'” on Wikipedia, unverified\n“'+sentence.slice(0,600)+'”\n'+link,episodes:[sentence,link]}
}
