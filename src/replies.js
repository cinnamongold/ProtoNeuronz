// Learn equivalences and substitution patterns from local demonstrations.
// Never execute an inferred answer or treat assistant history as evidence.
function replyTokens(text){
 return normSpace(text).match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*|[^\p{L}\p{N}\s.,!?]/gu)||[]
}
function replyVocabulary(){
 const parent=new Map()
 function root(x){
  while(parent.has(x))x=parent.get(x)
  return x
 }
 for(const f of activeFacts()){
  if(f.rel!=='equivalent'||f.negative||opposing(f))continue
  const a=root(f.subject),b=root(f.value)
  if(a!==b)parent.set(a,b)
 }
 return {root,parent}
}
function equivalentTurn(text){
 const match=normSpace(text).match(/^([\p{L}][\p{L}'-]{0,36})\s*=\s*([\p{L}][\p{L}'-]{0,36})$/u)
 if(!match||match[1]===match[2])return
 const record=storeRelation({subject:match[1],rel:'equivalent',value:match[2],negative:false,source:text})
 cognition.syncFacts(language.facts)
 return {kind:'teaching',facts:[record.fact],text:match.slice(1).join(' ↔ '),episodes:[text]}
}
function learnedReply(text){
 const input=replyTokens(text)
 if(!input.length||input.length>48)return
 const {root}=replyVocabulary(),words=input.map(root)
 const candidates=[],patterns=new Map()
 for(const pair of language.pairs){
  const query=replyTokens(pair.q)
  if(query.length!==words.length)continue
  const different=[]
  for(let i=0;i<words.length;i++)if(words[i]!==root(query[i]))different.push(i)
  if(!different.length){
   if(canonicalPair(text)===pair.q)return {kind:'grounded',text:pair.a,episodes:[pair.q],origin:'exact'}
   candidates.push(pair)
  }
  if(different.length!==1||words.length<2)continue
  const slot=different[0],old=query[slot]
  if(!/^[\p{L}\p{N}]+$/u.test(old)||!/^[\p{L}\p{N}]+$/u.test(input[slot]))continue
  const parts=pair.a.split(/([\p{L}\p{N}]+)/u)
  const indexes=parts.map((p,i)=>p.toLowerCase()===old?i:-1).filter(i=>i>=0)
  if(indexes.length!==1)continue
  const i=indexes[0]
  const replacement=input[slot]
  parts[i]=parts[i][0]===parts[i][0].toUpperCase()?replacement[0].toUpperCase()+replacement.slice(1):replacement
  const answer=parts.join(''),key=JSON.stringify([slot,answer])
  if(!patterns.has(key))patterns.set(key,{answer,examples:new Map()})
  patterns.get(key).examples.set(root(old),pair.q)
 }
 if(candidates.length){
  if(new Set(candidates.map(x=>x.a)).size!==1)return {kind:'conflict',text:candidates.map(p=>p.q+' → '+p.a).join('\n')}
  return {kind:'grounded',text:candidates[0].a,episodes:[candidates[0].q],origin:'equivalent'}
 }
 const supported=[...patterns.values()].filter(p=>p.examples.size>=2)
 if(supported.length===1&&patterns.size===1)return {kind:'inference',text:supported[0].answer,episodes:[...supported[0].examples.values()],origin:'analogy'}
}
function replyGap(text){
 const key=canonicalPair(text)
 language.pending=key
 language.lastQuestion=key
 const terms=replyTokens(text)
 const label=terms.slice(0,6).join(' ').slice(0,65)
 return {kind:'unknown',gap:true,origin:'unanswered',text:'∅ · '+(label||String(text).slice(0,40)),realize:null}
}
function groundConversation(text,result){
 if(result.kind!=='conversation'&&!result.realize&&!result.gap)return result
 const learned=learnedReply(text)
 if(learned)return {...result,...learned,realize:null}
 const words=replyTokens(text)
 const {root,parent}=replyVocabulary()
 const facts=activeFacts().filter(f=>!f.negative&&!opposing(f))
 const selected=words.length===1?facts.filter(f=>root(f.subject)===root(words[0])):[]
 if(selected.length){
  const lines=selected.map(f=>f.rel==='equivalent'?f.subject+' ↔ '+f.value:f.source)
  return {kind:'grounded',origin:'memory',text:lines.slice(-4).join('\n'),episodes:lines}
 }
 if(words.length===1&&words[0].length>2){
  const hits=facts.filter(f=>replyTokens(f.value).map(root).includes(root(words[0])))
  if(hits.length){
   const lines=hits.slice(-3).map(f=>f.source)
   return {kind:'grounded',origin:'memory',text:lines.map(s=>'“'+s+'”').join('\n'),episodes:lines}
  }
 }
 if(words.length===1&&parent.size){
  const group=[...new Set([...parent.keys(),...parent.values()])].filter(w=>root(w)===root(words[0]))
  if(group.length>1)return {kind:'grounded',origin:'equivalence',text:group.join(' ↔ '),episodes:group}
 }
 return {...result,...replyGap(text)}
}
