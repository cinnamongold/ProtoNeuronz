// Session-only simulated expression. Never infer the user's feelings from
// punctuation, and keep learned associations separate from current mood.
const expressions=new Map(Object.entries({
 cry:'sad',smile:'happy',laugh:'amused',frown:'disappointed',tremble:'nervous',blush:'embarrassed',sigh:'weary',cheer:'excited',glare:'angry'
}))
let mood=null,pendingRoutine=null,lastRoutine=null
function resetExpression(){mood=null;pendingRoutine=null;lastRoutine=null}
function express(move,reason){
 mood={name:expressions.get(move),move,reason,remaining:5}
}
function emotionalTurn(raw){
 const q=clauseText(raw)
 if(/^(?:how (?:are you feeling|do you feel)|what(?:'s| is) your mood|why are you (?:crying|sad|happy|laughing|smiling|angry|nervous|excited|upset))$/.test(q)){
  return {kind:'grounded',text:mood?[mood.name,mood.reason].join(' · '):'Mood · neutral'}
 }
 if(/^(?:stop (?:crying|laughing|smiling|acting|that)|calm down|reset your mood)$/.test(q)){
  mood=null
  return {kind:'grounded',text:'Mood · neutral'}
 }
 if(/^(?:that(?:’s|'s|s| is) not what i (?:meant|wanted)|you misunderstood|you got that wrong)/.test(q)){
  const last=pendingRoutine||lastRoutine
  if(last)return {kind:'grounded',text:last.name+' → '+last.body,episodes:[last.body]}
  return replyGap(raw)
 }
 if(/^(?:i feel|i am|i'm|im) (?:really |so |very )?(sad|upset|lonely|anxious|nervous|scared|frustrated|angry|happy|excited|proud)(?: (?:about|because|that|over) (.+))?$/.test(q)){
  const [,feeling,reason]=q.match(/ (sad|upset|lonely|anxious|nervous|scared|frustrated|angry|happy|excited|proud)(?: (?:about|because|that|over) (.+))?$/)
  const good=['happy','excited','proud'].includes(feeling)
  express(good?'smile':'frown','you said you felt '+feeling)
  return {kind:'tool',motion:[mood.move],text:mood.name+' · '+mood.move}
 }
 if(mood&&--mood.remaining<=0)mood=null
}
// Connect personal reactions to learned causes. Keep possibilities scoped
// to the person who reported them and show the supporting path.
function reactionTurn(raw){
 const q=clauseText(raw)
 const lesson=q.match(/^(.+?) (makes|make|does not make|do not make) (me|[a-z][\w-]*) feel ([a-z-]+)$/)
 if(lesson&&!/[?]$/.test(raw.trim())&&!/^(?:what|why|how|if|who|does|when) /.test(q)){
  const [,event,verb,who,feeling]=lesson
  const subject=who==='me'?'self':who
  const atom=readAtom((!verb.includes("not")?'':'!')+'reaction('+subject+','+nounTerm(event)+','+feeling+')')
  if(!atom)return {kind:'unknown',text:'Could you shorten the event or feeling?'}
  return teachClause(formatAtom(atom),[who,event,feeling].join(' · '))
 }
 const ask=q.match(/^how (?:might|would|could|does|do) (i|[a-z][\w-]*) feel (?:if|about|after|when) (.+)$/)
 if(!ask)return
 const who=ask[1]==='i'?'self':ask[1]
 const reactions=naturalRules().map(row=>row.fact).filter(a=>a?.name==='reaction'&&a.args[0]===who&&a.args.length===3)
 if(!reactions.length)return {kind:'unknown',text:'Missing reactions · '+who}
 const start=nounTerm(ask[2].replace(/ happens$/,''))
 const paths=new Map([[start,[start]]])
 const all=activeFacts()
 const links=all.filter(f=>f.rel==='causes'&&!f.negative&&!opposing(f,all))
 for(const [event,path] of paths){
  for(const f of links){
   const next=nounTerm(f.value)
   if(nounTerm(f.subject)===event&&!paths.has(next))paths.set(next,[...path,next])
  }
 }
 const hits=reactions.filter(a=>!a.negative&&paths.has(a.args[1]))
 const lines=hits.map(a=>[...paths.get(a.args[1]),a.args[2]].join(' → ').replaceAll('-',' '))
 if(!lines.length)return {kind:'unknown',text:'Missing reaction · '+start}
 const conflict=hits.some(a=>reactions.some(b=>atomKey(oppositeAtom(a))===atomKey(b)))
 return {kind:conflict?'conflict':'inference',text:(conflict?'The reports disagree. ': (who==='self'?'You':who)+' might feel '+[...new Set(hits.map(a=>a.args[2]))].join(' and ')+'. ')+lines.join('\n'),episodes:lines}
}
