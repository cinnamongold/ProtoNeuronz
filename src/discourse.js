// A symbolic discourse graph. Each edge retains the speaker's actual verb,
// arguments and evidence. Questions and answers are grammatical transforms
// of those edges. There is no response corpus, optimizer or model lookup.
let discourse=[],topicEdge=null,awaitReason=false
function resetDiscourse(rows){
 discourse=[];topicEdge=null;awaitReason=false;openQuestion=null
 if(!Array.isArray(rows))return
 for(const r of rows.slice(-160)){
  if(!r||!['subject','verb','object','reason','source'].every(k=>typeof r[k]==='string'&&r[k].length<=500))continue
  if(!r.subject||!r.verb||!r.object)continue
  discourse.push({subject:r.subject,verb:r.verb,object:r.object,reason:r.reason,source:r.source,negative:r.negative===true,progressive:r.progressive===true})
 }
}
const dKey=x=>x.toLowerCase().replace(/^(?:the|a|an) /,'').replace(/[.!?]+$/,'').trim()
const dCap=s=>s.slice(0,1).toUpperCase()+s.slice(1)
const dShift=s=>s.replace(/\b(i'm|i’ve|i've|i’ll|i'll|i am|i was|myself|mine|my|me|i)\b/gi,m=>({
 "i'm":"you're","i've":"you've","i'll":"you'll","i’ve":"you’ve","i am":"you are","i was":"you were",myself:'yourself',mine:'yours',my:'your',me:'you',i:'you'
})[m.toLowerCase()])
function dSubject(r){return dKey(r.subject)==='i'?'you':dShift(r.subject)}
function dPast(verb){return pastForms.has(verb)||verb.endsWith('ed')}
const pastForms=new Map(Object.entries({went:'go',got:'get',met:'meet',made:'make',took:'take',lost:'lose',ate:'eat',ran:'run',left:'leave',bought:'buy',found:'find',won:'win',wrote:'write',read:'read',broke:'break',saw:'see',had:'have',gave:'give',built:'build',spent:'spend'}))
function dBase(r){
 const verb=r.verb.toLowerCase()
 if(r.negative)return verb
 if(verb.endsWith('ied'))return verb.slice(0,-3)+'y'
 if(verb.endsWith('ed')&&!pastForms.has(verb))return verb.slice(0,-2).replace(/([^aeiou])\1$/,'$1')
 return pastForms.get(verb)||(dKey(r.subject)==='i'?verb:baseVerb(verb))
}
function dAux(r){return r.progressive?(r.subject==='I'?'are':'is'):dPast(r.verb)?'did':dKey(r.subject)==='i'?'do':'does'}
function dClause(r,reason=true){
 const verb=r.progressive?dAux(r)+' '+r.verb:r.negative?dAux(r)+"n't "+dBase(r):r.verb
 return dSubject(r)+' '+verb+' '+dShift(r.object)+(reason&&r.reason?' because '+dShift(r.reason):'')
}
function dAnswer(rows,parts,origin='discourse'){
 topicEdge=rows.at(-1)
 return {kind:rows.length>1?'inference':'grounded',origin,text:parts.map(dCap).join(' '),episodes:[...new Set(rows.map(r=>r.source))]}
}
// Match a supplied reason to an independent statement. Reconstruct a
// linked explanation on demand so corrected facts remove old derivations.
function dReason(row){
 const path=[row],seen=new Set(path)
 while(path.length<5&&path.at(-1).reason){
  const key=dKey(dShift(path.at(-1).reason))
  const next=discourse.filter(r=>!seen.has(r)&&r.reason&&!dOpposed(r)&&dKey(dClause(r,false))===key)
  if(next.length!==1)break
  path.push(next[0]);seen.add(next[0])
 }
 const parts=path.map((r,i)=>i?dShift(r.reason):dClause(r))
 const result=dAnswer(path,parts.length<2?[parts[0]+'.']:[...path.slice(1).reverse().map(r=>dClause(r)+'.'), 'that’s why '+dClause(row,false)+'.'],'reason-chain')
 topicEdge=row
 return result
}

function dSummary(rows){
 if(rows.length===1&&rows[0].reason&&!dOpposed(rows[0]))return dReason(rows[0])
 const used=rows.slice(-6),parts=[]
 for(const row of used){
  const previous=used[used.indexOf(row)-1]
  if(previous&&parts.at(-1)?.indexOf(" and ")===-1&&dKey(previous.subject)===dKey(row.subject)&&!row.negative&&!previous.negative&&!previous.reason&&parts.length){
   parts[parts.length-1]=parts.at(-1).slice(0,-1)+' and '+dClause(row).slice(dSubject(row).length+1)+'.'
  }else parts.push(dClause(row)+'.')
 }
 const result=dAnswer(used,parts)
 if(used.some(dOpposed)){
  result.kind='conflict'
  result.text=used.map(r=>dCap(dClause(r))+'.').join(' ')
 }
 return result
}
function dResolve(subject){
 if(/^(?:he|she|they|it)$/i.test(subject))return topicEdge?.subject
 return subject
}
function dRelation(sentence,last){
 const progressive=/^(?:i am|i'm|im|[A-Z][a-z]+ is) [a-z]+ing /i.test(sentence)
 const clean=progressive?sentence.replace(/^(?:i am|i'm|im) /i,'I ').replace(/^([A-Z][a-z]+) is /,'$1 '):sentence
 const m=clean.replace(/\bdont\b/ig,"don't").replace(/\bdoesnt\b/ig,"doesn't").replace(/^i (?:just|recently|finally|really) /i,'I ').match(/^((?:my )?[\p{L}][\p{L}'-]{0,30}) (?:(do not|does not|don't|doesn't) )?([a-z]+) (.+)$/iu)
 if(!m)return
 let [,subject,neg,verb,tail]=m
 const personal=subject.toLowerCase()==='i'
 if(personal)subject='I'
 else if(/^(he|she|it)$/i.test(subject)){
  if(!last||last.subject==='I')return
  subject=last.subject
 }else if(/^(?:my|your|it|we|you|he|she|they|that|there|this|someone|a|an|the|if|when|what|who|why|how|is|are|do|can|does|will|could|should|would|please|and|or|no|not|so|hey|hello|now|never|maybe|actually|teach|learn|forget|remember|compare|assign|calculate|tell|show|make|try|give|let|every|any|in|on|at|all|sometimes|today|yesterday|tomorrow|everyone)$/i.test(subject))return
 verb=verb.toLowerCase()
 if(!personal&&!neg&&!verb.endsWith('s')&&!dPast(verb)&&!progressive)return
 if(/^(?:is|are|am|was|were|has|have|had|can|could|will|shall|do|does|did|may|might|should|would|must|feel|feels|think|guess|wonder|want|prefer|wish|need|believe|said|know|mean|meant|told|never|not|just|also|really|often|always|sometimes|usually|probably|currently|actually|only|already|still|dont|cant|before|after|above|below|causes|means|leads|asked|used|saw|heard|like)$/i.test(verb)&&!(personal&&verb==='like'))return
 if(!personal&&!/^(?:[A-Z]|my )/.test(subject)&&!discourse.some(r=>dKey(r.subject)===dKey(subject))&&!/ because /i.test(tail))return
 if(/\b(?:if|maybe|might|probably|would|could|apparently)\b|[?:;=<>]/i.test(tail))return
 let [object,...rest]=tail.replace(/ too$/i,'').split(/ because /i)
 const reason=rest.join(' because ')
 if(last&&/^it$/i.test(object)&&last.subject===subject)object=last.object
 if(!object||object.length>120||/^(?:you to|that |not |no |never )/i.test(object))return
 if(!personal&&/^(?:likes|uses|eats|contains|lives|needs)$/.test(verb)&&!reason&&!discourse.some(r=>dBase(r)===baseVerb(verb)))return
 if(!personal&&neg&&verb.endsWith('s'))return
 return {subject,verb,object,negative:!!neg,reason,progressive,source:sentence}
}
// A missing fourth edge in a rectangle suggests a question, never a fact.
// Compare positive records with the same verb and the same object.
let openQuestion=null
function dMissing(row){
 if(row.negative||row.progressive||dPast(row.verb)||dOpposed(row))return
 const valid=r=>!r.negative&&!r.progressive&&!dPast(r.verb)&&!dOpposed(r)
 const others=discourse.filter(r=>dKey(r.subject)!==dKey(row.subject)&&valid(r))
 for(const match of others.slice().reverse()){
  if(dBase(match)!==dBase(row)||dKey(match.object)!==dKey(row.object))continue
  const shared=dCommon(dKey(match.subject),dKey(row.subject))
  if(!shared)continue
  for(const [from,to] of [[match,row],[row,match]]){
   for(const extra of discourse.slice().reverse()){
    if(dKey(extra.subject)!==dKey(from.subject)||!valid(extra)||dBase(extra)!==dBase(row))continue
    if(discourse.some(r=>dKey(r.subject)===dKey(to.subject)&&dBase(r)===dBase(extra)&&dKey(r.object)===dKey(extra.object)))continue
    if(/\b(my|his|her|their|our|your|me|us|him|them|it)\b/i.test(extra.object))continue
    const question=dCap(dAux(to))+' '+dSubject(to)+' also '+dBase(to)+' '+extra.object+'?'
    if(chat.some(m=>m.role==='organism'&&m.text.endsWith(question)))continue
    openQuestion={...to,object:extra.object,reason:'',source:question}
    topicEdge=row
    return {...shared,text:shared.text+' '+question,episodes:[...shared.episodes,extra.source],origin:'open-question'}
   }
  }
 }
}

function dLearn(edges,revision,confirmation=false){
 for(const row of edges){
  const same=r=>dKey(r.subject)===dKey(row.subject)&&dBase(r)===dBase(row)
  discourse=discourse.filter(r=>!same(r)||((!revision||confirmation)&&(dKey(r.object)!==dKey(row.object)||r.negative!==row.negative)))
  discourse.push(row)
 }
 discourse=discourse.slice(-160)
 const row=edges.at(-1)
 const cause=discourse.findLast(r=>r!==row&&r.reason&&dKey(dShift(r.reason))===dKey(dClause(row,false)))
 if(cause&&row.reason&&!dOpposed(row)&&!dOpposed(cause))return dReason(cause)
 if(!revision&&edges.length===1){
  const question=dMissing(row)
  if(question)return question
 }
 const related=discourse.filter(r=>r!==row&&dKey(r.object)===dKey(row.object)&&dKey(r.subject)!==dKey(row.subject))
 if(related.length&&edges.length===1&&!row.negative&&!dOpposed(row)){
  const other=related.filter(r=>!r.negative&&!dOpposed(r)).at(-1)
  if(other){
   if(!dPast(row.verb)&&!row.progressive&&dBase(other)===dBase(row)&&!other.reason&&!row.reason)return dCommon(dKey(other.subject),dKey(row.subject))
   return dSummary([other,row])
  }
 }
 if(edges.length>1||revision)return dSummary(edges)
 if(dOpposed(row))return dSummary(discourse.filter(r=>r===row||(dKey(r.subject)===dKey(row.subject)&&dBase(r)===dBase(row)&&dKey(r.object)===dKey(row.object))))
 if(!row.reason){
  if(dPast(row.verb)){
   const query=dShift(row.object)
   const part=/^(?:to|from|at|in) /.test(query)?'how was '+query.replace(/^\w+ /,''):'what happened '+(/^(?:my |your |the |a |an )/.test(query)?'with '+query:'after '+dClause(row,false))
   return dAnswer([row],[part+'?'],'curiosity')
  }
  awaitReason=true
  return dAnswer([row],['why '+dAux(row)+' '+dSubject(row)+(row.negative?' not':'')+' '+dBase(row)+' '+dShift(row.object)+'?'],'curiosity')
 }
 const next=discourse.find(r=>dKey(r.subject)===dKey(row.object))
 if(next)return dSummary([row,next])
 return dSummary([row])
}
// Traverse both ends of a relation for explanation, keeping every verb in
// its original direction. Negative and disputed links never bridge a path.
function dOpposed(row){
 return discourse.some(r=>dKey(r.subject)===dKey(row.subject)&&dBase(r)===dBase(row)&&dKey(r.object)===dKey(row.object)&&r.negative!==row.negative)
}
function dPath(left,right){
 const queue=[[left,[]]],seen=new Set([left])
 for(const [node,path] of queue){
  if(path.length===5)continue
  for(const r of discourse){
   const a=dKey(r.subject),b=dKey(r.object)
   const next=node===a?b:node===b?a:null
   if(!next||seen.has(next)||r.negative||dOpposed(r))continue
   if(next===right)return dSummary([...path,r])
   seen.add(next);queue.push([next,[...path,r]])
  }
 }
}
function dCommon(left,right){
 const known=key=>discourse.filter(r=>dKey(r.subject)===key&&!r.negative&&!dOpposed(r))
 const a=known(left),b=known(right)
 const pairs=a.map(r=>[r,b.find(s=>!dPast(s.verb)&&!dPast(r.verb)&&!s.progressive&&!r.progressive&&dBase(s)===dBase(r)&&dKey(s.object)===dKey(r.object))]).filter(([,s])=>s)
 if(!pairs.length)return
 const parts=pairs.map(([r,s])=>dSubject(r)+' and '+dSubject(s)+' both '+dBase(r)+' '+dShift(r.object)+'.')
 return dAnswer(pairs.flat(),parts,'common-ground')
}
// Infer candidate paraphrases only from repeated agreement on distinct
// subject/object pairs. Cite the observed expression and mark the guess.
function dParaphrase(subject,predicate){
 const rows=discourse.filter(r=>!r.negative&&!dOpposed(r))
 const evidence=new Map()
 for(const r of rows.filter(r=>dBase(r)===predicate)){
  for(const s of rows){
   if(dBase(s)===predicate||dKey(s.subject)!==dKey(r.subject)||dKey(s.object)!==dKey(r.object))continue
   if(!evidence.has(dBase(s)))evidence.set(dBase(s),[])
   evidence.get(dBase(s)).push([r,s])
  }
 }
 const options=[]
 for(const [verb,pairs] of evidence){
  if(new Set(pairs.map(([r])=>dKey(r.subject))).size<2||new Set(pairs.map(([r])=>dKey(r.object))).size<2)continue
  const matches=rows.filter(r=>dKey(r.subject)===subject&&dBase(r)===verb)
  for(const match of matches){
   if(discourse.some(r=>dKey(r.subject)===subject&&dBase(r)===predicate))continue
   options.push({match,pairs,verb})
  }
 }
 if(options.length!==1)return
 const {match,pairs,verb}=options[0]
 return dAnswer([...pairs.slice(-2).flat(),match],[dClause(match)+'.',verb+' ≈ '+predicate+'?'],'possible-link')
}

function discourseTurn(raw){
 const pending=openQuestion
 openQuestion=null
 const waiting=awaitReason
 awaitReason=false
 if(raw.length>500||tutoring.active||/=>|[:=]/.test(raw))return
 const text=raw.trim().replace(/[’]/g,"'").replace(/\s+/g,' ').replace(/[.!?]+$/,'')
 if(!text)return
 if(!discourse.length&&/^(?:what|why|how|when|where|who|which) /i.test(text))return
 const reason=text.match(/^(?:because|since) (.+)$/i)
 if(waiting&&topicEdge&&reason&&!raw.includes('?')){
  topicEdge.reason=reason[1]
  topicEdge.source=(topicEdge.source+' because '+reason[1]).slice(0,500)
  return dSummary([topicEdge])
 }
 const q=dKey(text)
 const verify=q.match(/^(?:does|did|do) ((?:my )?[\p{L}'-]+) (.+)$/u)
 if(verify){
  const name=dResolve(verify[1])
  const rows=discourse.filter(r=>name&&dKey(r.subject)===dKey(name)&&[r.object.toLowerCase(),dKey(r.object)].some(obj=>verify[2]===dBase(r)+' '+obj))
  if(rows.length)return dSummary(rows)
 }
 const pair=q.match(/^(?:how are|what connects|what do|what's the connection between|what is the connection between) (.+?) (?:and|to) (.+?)(?: connected| related| have in common| share)?$/)
 if(pair){
  const id=x=>/^(?:me|i)$/.test(x)?'i':dKey(x)
  const left=id(pair[1]),right=id(pair[2])
  if(left!==right)return q.startsWith('what do ')?dCommon(left,right):dPath(left,right)
 }
 if(topicEdge&&/^(?:what do we (?:share|have in common)|how are we connected)$/.test(q)){
  const other=dKey(topicEdge.subject)==='i'?discourse.findLast(r=>r.subject!=='I'):topicEdge
  if(other)return q.startsWith('how')?dPath('i',dKey(other.subject)):dCommon('i',dKey(other.subject))
 }
 if(pending&&/^(?:yes|yeah|yep|no|nope|yes i do|no i don't)$/.test(q)){
  const negative=q.startsWith('no')
  const accepted={...pending,negative,verb:negative?dBase(pending):pending.verb,source:(pending.source+' '+text).slice(0,500)}
  return dLearn([accepted],true,true)
 }
 const about=q.match(/^(?:what (?:do you know|can you tell me|do you remember) about|tell me about|summarize|what about|how about|and) (.+)$/)
 if(about){
  const key=about[1]==='me'?'i':dKey(about[1])
  const matches=discourse.filter(r=>dKey(r.subject)===key||dKey(r.object)===key)
  if(matches.length)return dSummary(matches)
 }
 if(topicEdge&&/^(?:why|how come|why is that)$/.test(q)&&topicEdge.reason)
  return dAnswer([topicEdge],[dShift(topicEdge.reason)+'.'])
 const who=q.match(/^who (.+)$/)
 const ask=q.match(/^(what|who|why|where|how come) (?:do|does|did|am|is|are) ((?:my )?[\p{L}'-]+) (.+)$/u)
 if(ask){
  const subject=dResolve(ask[2])
  const rows=discourse.filter(r=>subject&&dKey(r.subject)===dKey(subject)&&
   (ask[3]===dBase(r)||ask[3]===dBase(r)+' '+r.object.split(' ')[0].toLowerCase()||ask[3]+'d'===r.verb||ask[3]===dBase(r)+' '+r.object.toLowerCase()||ask[3]===dBase(r)+' '+dKey(r.object)))
  if(rows.length){
   if(/^(why|how come)$/.test(ask[1])&&!rows.some(r=>r.reason))return replyGap(raw)
   if(ask[1]==='where'&&!rows.every(r=>/^(at|in|on|near|from|under) /i.test(r.object)))return
   return dSummary(rows)
  }
  if(subject&&ask[1]==='what')return dParaphrase(dKey(subject),ask[3])
 }
 if(who){
  // Join nested clauses from right to left. Every hop must be supported.
  const chain=who[1].split(/ (?:the )?(?:person|one|thing|team|group|company) (?:who|that|which) /)
  if(chain.length>6)return
  let target=chain.pop(),layers=[]
  let rows=discourse.filter(r=>!r.negative&&!dOpposed(r)&&(target===r.verb+' '+r.object.toLowerCase()||target===r.verb+' '+dKey(r.object)||target===dBase(r)+' '+dKey(r.object)))
  if(!rows.length)return
  layers.push(rows)
  while(chain.length){
   const predicate=chain.pop()
   rows=discourse.filter(r=>!r.negative&&!dOpposed(r)&&(r.verb===predicate||dBase(r)===predicate)&&layers.at(-1).some(y=>dKey(y.subject)===dKey(r.object)))
   if(!rows.length)return replyGap(raw)
   layers.push(rows)
  }
  const used=[...rows]
  for(let i=layers.length-2;i>=0;i--){
   rows=layers[i].filter(y=>rows.some(r=>dKey(r.object)===dKey(y.subject)))
   used.push(...rows)
  }
  return dSummary(used)
 }
 if(raw.includes('?')||/^(?:why|what|how|who|where|when|which|if|suppose) /i.test(text))return
 const revision=/^(?:actually|correction)[, ]+/i.test(text)
 const parts=text.replace(/^(?:actually|correction)[, ]+/i,'').split(/[.!] +/)
 if(parts.length>8)return
 const rows=[]
 for(const sentence of parts){
  const row=dRelation(sentence,rows.at(-1)||topicEdge)
  if(!row)return
  rows.push(row)
 }
 return dLearn(rows,revision)
}
