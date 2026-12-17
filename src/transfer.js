// Ratios are reversible, causal paths are directional and only suggest possibilities.
const initialUnits=['1 minute = 60 seconds','1 hour = 60 minutes','1 day = 24 hours','1 week = 7 days','1 meter = 100 centimeters','1 kilometer = 1000 meters','1 centimeter = 10 millimeters','1 kilogram = 1000 grams','1 gram = 1000 milligrams','1 liter = 1000 milliliters','1 foot = 12 inches','1 yard = 3 feet','1 mile = 5280 feet','1 inch = 2.54 centimeters'];
const publicTopics=new Set('star stars planet planets sunlight photosynthesis gravity entropy evolution electricity magnetism relativity friction inertia water oxygen hydrogen nitrogen carbon gold iron mercury venus earth mars jupiter saturn neptune uranus sun moon tides astronomy biology chemistry physics mathematics algebra calculus geometry democracy economics inflation philosophy neuroscience memory neurons mitochondria dna rna osmosis diffusion ecosystems biodiversity respiration volcanoes earthquakes tectonics glaciers electricity thermodynamics light sound energy waves radiation atoms molecules proteins cells electricity superconductivity quantum mechanics'.split(' ').concat(['black holes','climate change','solar energy','tidal acceleration','quantum mechanics','natural selection','plate tectonics','the solar system']));
let lastScale=null,measures=[],unitIndex=new Map(),trace=[],autoTopics=false;
function unit(s){
 if(s==='feet')return 'foot'
 if(s==='inches'||s==='boxes')return s.slice(0,-2)
 return /(?:ss|us|is|gas)$/.test(s)?s:s.replace(/s$/,'')
}
function quantity(n,name){
 const many=Math.abs(n)!==1
 const noun=!many?name:name==='foot'?'feet':/x$|ch$|ss$/.test(name)?name+'es':name+'s'
 return n+' '+noun
}
function ratio(s){
 const m=s.match(/^(\d{1,9}(?:\.\d{1,8})?) ([a-z]{2,30}) (?:=|equals?|is) (\d{1,9}(?:\.\d{1,8})?) ([a-z]{2,30})$/);
 if(!m||+m[1]<=0||+m[3]<=0||unit(m[2])===unit(m[4]))return;
 return {a:unit(m[2]),b:unit(m[4]),k:m[3]/m[1],source:s};
}
function reindex(){
 unitIndex.clear();
 for(const e of measures)if(!e.old){
  for(const [a,b,k] of [[e.a,e.b,e.k],[e.b,e.a,1/e.k]]){
   if(!unitIndex.has(a))unitIndex.set(a,[]);
   unitIndex.get(a).push({b,k,source:e.source});
  }
 }
}
function restoreMeasures(rows){
 lastScale=null;autoTopics=false;trace=[];
 measures=initialUnits.map(source=>({...ratio(source),base:true}));
 if(Array.isArray(rows))for(const row of rows){
  const e=typeof row?.source==='string'&&ratio(row.source);
  if(e)measures.push({...e,old:row.old===true,at:String(row.at||'').slice(0,40)});
 }
 reindex();
}
restoreMeasures();
function conversion(a,b,n){
 const seen=new Map([[a,{v:1,path:[]}]]),queue=[a];
 for(let i=0;i<queue.length;i++){
  const from=seen.get(queue[i]);
  for(const e of unitIndex.get(queue[i])||[]){
   const v=from.v*e.k,prior=seen.get(e.b);
   if(!Number.isFinite(v)||!v)return {kind:'unknown',text:'Ratio outside numeric range.'};
   if(prior){
    if(Math.abs(v/prior.v-1)>1e-9)return {kind:'conflict',text:'Inconsistent measurements. Check these relationships:\n'+[...new Set([...from.path,e.source,...prior.path])].join('\n')};
   }else{seen.set(e.b,{v,path:[...from.path,e.source]});queue.push(e.b)}
  }
 }
 const hit=seen.get(b);
 if(!hit||!Number.isFinite(hit.v*n)||!Number.isFinite(n))return {kind:'unknown',text:'I don’t know how '+a+' relates to '+b+'.'};
 trace=hit.path;
 lastScale={a,b,n};
 return {kind:'inference',text:quantity(n,a)+' → '+quantity(Number((hit.v*n).toPrecision(12)),b)+'\n'+trace.join(' · ')};
}
function transfer(raw,all){
 const s=raw.trim().toLowerCase().replace(/[?.!]+$/,'').replace(/\s+/g,' ');
 const prev=lastScale;
 if(!/^(why|how do you know|explain that)$/.test(s))lastScale=null;
 const again=s.match(/^(?:and|what about|how about) (\d{1,10}(?:\.\d{1,8})?)(?: ([a-z]+))?$/)
 if(prev&&again&&(!again[2]||unit(again[2])===prev.a))return conversion(prev.a,prev.b,+again[1])
 const change=s.match(/^(?:and |what about )?(?:in|to) ([a-z]+)$/)
 if(prev&&change)return conversion(prev.a,unit(change[1]),prev.n)
 const fix=/^(?:actually|correction)[:,]? /.test(s);
 const claim=s.replace(/^(?:actually|correction)[:,]? /,'')
  .replace(/^(?:one|each|every|a|an) ([a-z]+) (?:has|contains|holds|equals|is) (\d+(?:\.\d+)?) ([a-z]+)$/,'1 $1 = $2 $3')
 const e=ratio(claim);
 if(e){
  const pair=measures.filter(x=>!x.old&&((x.a===e.a&&x.b===e.b)||(x.a===e.b&&x.b===e.a)));
  if(fix)for(const x of pair)if(!x.base)x.old=true;
  if(!pair.some(x=>!x.old&&x.source===e.source))measures.push({...e,at:new Date().toISOString()});
  reindex();
  const check=conversion(e.a,e.b,1);lastScale=null;
  trace=[e.source];
  if(check.kind==='conflict')return check;
  const adjacent=(unitIndex.get(e.b)||[]).find(x=>x.b!==e.a)
  const upstream=(unitIndex.get(e.a)||[]).find(x=>x.b!==e.b)
  if(adjacent||upstream){
   const combined=upstream?conversion(upstream.b,e.b,1):conversion(e.a,adjacent.b,1)
   lastScale=null
   return {...combined,kind:'teaching'}
  }
  return {kind:'teaching',text:(fix?'Updated':'Learned')+' · '+quantity(Number(e.k.toPrecision(12)),e.b)+' per '+e.a};
 }
 let m=s.match(/^(?:convert |what is )?(\d{1,10}(?:\.\d{1,8})?) ([a-z]+) (?:to|in|into) ([a-z]+)$/);
 if(m)return conversion(unit(m[2]),unit(m[3]),+m[1]);
 m=s.match(/^how many ([a-z]+) (?:are |is )?(?:there )?in (\d+(?:\.\d+)?|a|an) ([a-z]+)$/);
 if(m)return conversion(unit(m[3]),unit(m[1]),Number.isNaN(+m[2])?1:+m[2]);
 if(/^(?:why|how do you know|explain that)$/.test(s)&&trace.length)return {kind:'grounded',text:trace.join('\n')};
 const path=s.match(/^(?:can|could|does|how (?:can|could|does)) (.+?) (?:cause|lead to|result in) (.+)$/);
 const reverse=s.match(/^(?:what causes|what can cause|why does) (.+?)(?: happen)?$/);
 if(!path&&!reverse)return;
 const start=cleanEntity(path?path[1]:reverse[1]),goal=path&&cleanEntity(path[2]);
 const links=new Map();
 for(const f of all)if(f.rel==='causes'&&!f.negative&&!opposing(f,all)){
  const a=reverse?f.value:f.subject,b=reverse?f.subject:f.value;
  if(!links.has(a))links.set(a,[]);
  links.get(a).push([b,f]);
 }
 const queue=[[start,[]]],seen=new Set([start]);
 for(let i=0;i<queue.length;i++){
  const [a,chain]=queue[i];
  for(const [b,f] of links.get(a)||[]){
   if(seen.has(b))continue;
   seen.add(b);
   const next=reverse?[f,...chain]:[...chain,f];
   if(b===goal){
    trace=next.map(x=>x.source);
    return {kind:'inference',facts:next,text:(next.length===1?'Yes, according to your report. ':'Possible pathway, not a proven cause. ')+[start,...next.map(x=>x.value)].join(' → ')}
   }
   queue.push([b,next]);
  }
 }
 if(reverse&&queue.length>1){
  const facts=queue.slice(1).map(([,p])=>p[0]);trace=facts.map(x=>x.source);
  return {kind:'inference',facts,text:'Reported links that could contribute to '+start+':\n'+trace.join('\n')};
 }
 return {kind:'unknown',text:'I don’t know of a causal link here.'};
}
function inspectMemory(){
 return {routines:[...routines].map(([name,steps])=>name+' → '+steps.join(' → ')),logic:learnedLogic.slice(),units:measures.filter(x=>!x.old).map(x=>x.source),claims:activeFacts().map(x=>x.source),notes:externalNotes.map(x=>x.title+' · '+x.at),trace};
}
async function integrate(text){
 intentCandidate=null
 const original=text,explicit=researchIntent(text);
 if(!explicit)text=embeddedCalculation(text)||interpretTurn(text);
 if(explicit)lastScale=null;
 const follow=/^\?+$/.test(text)||/^(why|how do you know|explain that)[?.!]*$/i.test(text);
 if(!follow)trace=[];
 let result
 if(explicit){result=await researchPublic(explicit)
  if(result.kind==='research'&&/^how to /i.test(explicit)){
   const plan=motionPlan(clauseText(explicit).slice(7))
   if(plan){
    const rows=externalNotes.filter(n=>n.query===explicit&&motionEvidence(n))
    result.text=rows.length?'Related movement descriptions from Wikipedia, unverified\n'+rows.map(n=>n.title+'\n'+n.extract.slice(0,360)+'\nhttps://en.wikipedia.org/?curid='+n.id).join('\n\n'):
      'I found no clear description of that movement in the excerpts. I can still demonstrate it with my icon.'
   }
  }
  markRoute('explicit-research')}
 else for(const [stage,fn] of [
   ['expression',()=>emotionalTurn(original)],['reaction',()=>reactionTurn(original)],['action-plan',()=>actionTurn(original)],['source-cache',()=>cachedResearch(text)],['recent-conversation',()=>recallTurn(original)],
   ['conversation-repair',()=>repairConversation(original)],
   ['speech-act',()=>conversationalAct(original)],
   ['learned-logic',()=>reasonTurn(text)],
   ['natural-reasoning',()=>naturalTurn(text)],
   ['natural-planning',()=>planConversation(text)],
   ['transfer',()=>transfer(text,activeFacts())],['reference-resolution',()=>resolveReferences(text)],
   ['retained-source',()=>sourceFollowup(original)],
   ['ambiguous-mention',()=>{
    if(!intentCandidate||intentCandidate.run)return
    const claim=parseClaim(text)
    if(claim?.rel==='is'&&claim.subject.split(' ').length>2)
     return {kind:'conversation',text:'I took “'+intentCandidate.steps.join(' → ')+'” as a mention. I can demonstrate it here if you meant it as a request.'}
   }],['cognitive-runtime',()=>cognitiveDialogue(text)]]){
  result=fn();markRoute(stage,!!result);if(result)break
 }
 const topic=lookupTopic(text)
 if(result.kind==='teaching'&&result.realize==='retain'&&result.facts?.length===1)
  result={...result,...connectReport(result.facts[0]),realize:null}
 if(topic&&['conversation','unknown'].includes(result.kind)){
  const cache=cachedResearch('what did you find about '+topic+'?'),related=relatedEvidence(topic);
  if(cache.kind==='research')result=cache;
  else if(related)result=related;
  else if(autoTopics&&researchAllowed&&publicTopics.has(topic)){result=await researchPublic(topic);markRoute('auto-research')}
  else if(publicTopics.has(topic)&&!researchAllowed)result={kind:'unknown',text:'I don’t know that yet. You can enable Wikipedia in Settings.'};
 }
 result=groundConversation(original,result)
 if(result.facts?.length===1&&result.kind==='teaching'&&result.facts[0].rel==='name'&&result.facts[0].subject!=='@user')language.topic=result.facts[0].value
 if(result.episodes)trace=result.episodes
 else if(result.kind==='tool'&&result.verified)trace=[text+' → '+result.text]
 else if(result.facts?.length)trace=result.facts.map(f=>f.source||[f.subject,f.rel,f.value].join(' ')).filter(Boolean);
 else if(result.kind==='research')trace=result.text.split('\n').filter(x=>x.startsWith('https://'));
 else if(!trace.length||follow&&result.kind!=='grounded')trace=[];
 decideAudit(result,text)
 send('pathway',{kind:result.kind,labels:trace.length?trace.slice(0,12):[text.slice(0,72)],summary:result.text?.split('\n')[0]?.slice(0,140)});
 return result;
}
// A new link can complete a path in either direction. Never store its implication.
function connectReport(f){
 const all=activeFacts(),links=all.filter(x=>x.rel===f.rel&&!x.negative);
 if(!f.negative&&['causes','type','before','above'].includes(f.rel)){
  const neighbor=links.find(x=>(x.value===f.subject&&x.subject!==f.value||x.subject===f.value&&x.value!==f.subject)&&!opposing(x,all))
  if(neighbor){
   const pair=neighbor.value===f.subject?[neighbor,f]:[f,neighbor]
   const path=[pair[0].subject,pair[1].subject,pair[1].value]
   return {facts:pair,text:(f.rel==='causes'?'Possible pathway':f.rel==='type'?'Category chain':f.rel==='above'?'Top to bottom':'Earlier to later')+' · '+path.join(' → ')}
  }
 }
 return {facts:[f],text:f.rel==='causes'&&!f.negative?'Reported cause · '+f.subject+' → '+f.value:'You told me “'+f.source+'”'}
}
function lookupTopic(text){
 const s=text.trim().toLowerCase().replace(/[?.!]+$/,'')
 const definition=s.match(/^(?:what (?:is|are)|explain|tell me about|define) (?:a |an |the )?([a-z ]{2,60})$/)
 if(definition)return definition[1].trim()
 // Select only names from the public vocabulary. No surrounding words are sent.
 if(!/^(?:how|why) (?:does|do|can|is|are) /.test(s)||/\b(my|me|us|our|i|you|your|his|her|their)\b/.test(s))return
 const names=[...publicTopics].filter(t=>(' '+s+' ').includes(' '+t+' ')).sort((a,b)=>b.length-a.length)
 return names[0]
}
function relatedEvidence(topic){
 if(!publicTopics.has(topic))return
 const matches=[]
 for(const note of externalNotes){
  const line=note.extract.split(/(?<=[.!?])\s+/).find(line=>new RegExp('\\b'+topic+'\\b','i').test(line))
  if(line)matches.push(note.title+' · '+note.at+'\n“'+line.slice(0,320)+'”\nhttps://en.wikipedia.org/?curid='+note.id)
 }
 if(matches.length)return {kind:'research',text:'Related Wikipedia excerpts, unverified\n'+matches.slice(-2).join('\n\n')}
}

// Resolve requests against the actual conversation, keeping quotations separate from beliefs.
function recallTurn(text){
 const q=normSpace(text).replace(/[?!.]+$/,'')
 const prior=chat.slice(0,-1),users=prior.filter(x=>x.role==='user')
 const quote=rows=>rows.length?{kind:'grounded',text:rows.map(x=>'“'+x.text+'”').join('\n'),episodes:rows.map(x=>x.text)}:null
 const last=q.match(/^(?:what (?:did (i|you) (?:just |last )?(?:say|ask|tell you)|was (my|your) (?:last|previous) (?:question|message|reply))|repeat (my|your) last (?:message|reply))$/)
 if(last){
  const rows=['you','your'].includes(last[1]||last[2]||last[3])?prior.filter(x=>x.role==='organism'):users
  return quote(rows.slice(-1))
 }
 if(/^(?:what were we (?:just )?(?:discussing|talking about)|where were we|what was i talking about)$/.test(q)){
  return quote(users.filter(x=>!/[?]$/.test(x.text)&&x.text.length>2).slice(-3))
 }
 if(/^(?:why|how do you know|explain that)$/.test(q)||/^\?+$/.test(text)){
  if(trace.length)return {kind:'grounded',text:trace.join('\n'),episodes:trace}
  const previous=users.filter(x=>!/^\?+$/.test(x.text)).at(-1)
  if(previous)return {kind:'unknown',text:'I can’t justify my last reply to “'+previous.text.slice(0,160)+'”.'}
 }
 if(/^(?:what (?:do you remember|do you know|have you learned)|what did i teach you)$/.test(q)){
  const facts=activeFacts().slice(-5),units=measures.filter(m=>!m.base&&!m.old).slice(-5)
  const rows=[...facts,...units].map(f=>f.source)
  if(rows.length)return {kind:'grounded',text:rows.join('\n'),episodes:rows}
 }
}
function interpretTurn(text){
 const causal=text.match(/^([a-z][a-z -]*s) (?:cause|lead to) ([a-z][a-z -]*[.!]?)$/i)
 if(causal&&!/^(?:does|can|what|why|how|if|do|when|could|who) /i.test(text))return causal[1]+' causes '+causal[2]
 const q=normSpace(text).replace(/[?!.]+$/,'')
 const math=q.replace(/^(?:what(?:'s|s| is)|how much is|calculate|solve|can you (?:calculate|solve))\s+/,'')
  .replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-').replace(/\b(?:times|multiplied by)\b|×/g,'*')
  .replace(/\bdivided by\b|÷/g,'/').replace(/(\d)\s*x\s*(?=\d)/g,'$1*')
 if(/^[\d.()+*/% ^-]+$/.test(math)&&/\d/.test(math)&&/[+*/%^-]/.test(math))return math
 const name=q.match(/^(?:actually[, ]+)?(my [a-z]+) is (?:called|named) ([a-z'-]+)$/)
 if(name)return (q.startsWith('actually')?'actually, ':'')+name[1]+"'s name is "+name[2]
 if(/^(?:who am i|what(?:'s|s| is) my name|do you (?:know|remember) my name)$/.test(q))return 'what is my name?'
 const about=q.match(/^(?:what (?:do you remember|have you learned|can you tell me) about|do you remember|remind me about) (.+)$/)
 if(about)return 'what do you know about '+about[1]+'?'
 const target=q.match(/^(?:what(?:'s|s| is) (my [a-z]+)'?s name|what is (my [a-z]+) (?:named|called))$/)
 if(target)return "what is "+(target[1]||target[2])+"'s name?"
 return text
}
function resolveReferences(text){
 const intent=askIntent(text)
 if(!intent?.subject||intent.kind!=='get')return
 const all=activeFacts(),named=all.filter(f=>f.rel==='name'&&!f.negative&&!opposing(f,all))
 const names=new Set([intent.subject])
 const aliases=named.filter(f=>f.subject===intent.subject)
 if(aliases.length===1&&named.filter(f=>f.value===aliases[0].value).length===1)names.add(aliases[0].value)
 const owners=named.filter(f=>f.value===intent.subject)
 if(owners.length===1)names.add(owners[0].subject)
 if(names.size===1&&intent.rel!=='name')return
 const rows=all.filter(f=>names.has(f.subject)&&(!intent.rel||intent.rel===f.rel))
 if(!rows.length||rows.some(f=>opposing(f,all)||f.negative))return
 if(intent.rel==='name'&&rows.length!==1)return
 language.topic=aliases.length===1?aliases[0].value:intent.subject
 const facts=rows.slice(-6)
 const value=facts[0].source.match(/\bis\s+(.+?)[.!]*$/i)?.[1]||facts[0].value
 return {kind:'grounded',facts,text:intent.rel==='name'?value:facts.map(f=>f.source).join('\n')}
}

// Keep corrections and requests about the conversation out of semantic memory.
function repairConversation(text){
 const message=normSpace(text).replace(/[.!?…]+$/u,'')
 const previous=chat.slice(0,-1).findLast(turn=>turn.role==='organism')
 const respond=reply=>({kind:'conversation',text:reply})
 if(/^(?:hi|hey|hello|hey there|hello there)$/.test(message))return respond('Hey.')
 if(/^(?:bye|goodbye|see you|talk later)$/.test(message))return respond('See you.')
 if(/^(?:ok|okay|got it|alright|all right)$/.test(message))return respond('Okay.')
 if(previous?.text.startsWith('You told me “')){
  if(/\b(?:repeat|repeating|repeated|parrot|echo)\b/.test(message)&&/^(?:why|what|you)\b/.test(message))
   return respond('I treated your message as something to remember and echoed it back. Repeating it didn’t add anything.')
 }
 if(previous&&!trace.length&&/^(?:what (?:do you mean|are you talking about)|why did you say that)$|\b(?:have|mean|said|say|about) what$/.test(message))
  return respond('My last reply was unclear. I don’t have a specific answer to clarify.')
 if(/\b(?:you(?: are|'re)|this (?:thing|bot) is)\b/.test(message)&&/\b(?:dumb|stupid|brightest|nonsense|useless|wrong)\b/.test(message))
  return respond('What did I get wrong?')
 if(/^(?:yes|yeah|yep)[, ]+(?:i (?:did|said|told)|you (?:did|said))\b/.test(message))
  return respond('Got it.')
 if(/^(?:why|what|how|who|when|where) did you\b/.test(message))
  return respond('I don’t know how to answer that about my last reply.')
}
