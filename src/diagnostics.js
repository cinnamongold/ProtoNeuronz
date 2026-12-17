// The public report contains counters and decision categories. Keep text in one removable field.
let audit=null
function inventory(){
 return {discourse:discourse.length,routines:routines.size,logic:learnedLogic.length,facts:activeFacts().length,corrections:language.corrections,answerPairs:language.pairs.length,
  measures:unitIndex.size,ratioRecords:measures.length-initialUnits.length,notes:externalNotes.length,
  episodes:memories.length,nativeTurns,nativeUpdates,neuralVocabulary:vocab.length,spikes:e.total_spikes(),ticks:e.ticks()}
}
function beginAudit(text,ts){
 const at=performance.now()
 audit={turn:seq+1,at,last:at,steps:[],before:inventory(),input:{chars:text.length,tokens:ts.length,
 distinctTokens:new Set(ts).size,question:text.includes('?'),punctuationOnly:!/[\p{L}\p{N}]/u.test(text),
 recentTurns:chat.filter(x=>x.role==='user').length-1,topicAvailable:!!language.topic},
 network:{allowed:researchAllowed,automatic:autoTopics,attempted:false},privateData:{input:text}}
}
function markRoute(stage,matched=true){
 if(!audit)return
 const t=performance.now()
 audit.steps.push({stage,matched,ms:+(t-audit.last).toFixed(3)});audit.last=t
}
function decideAudit(result,normalized){
 if(!audit)return
 const i=result.interpretation
 audit.decision={origin:result.origin||result.kind,instruction:audit.instruction,motionSteps:result.motion?.length||0,kind:result.kind,verified:result.verified===true,normalized:normalized!==audit.privateData.input,
  evidence:{reportedFacts:result.facts?.length||0,traceEntries:trace.length,episodeQuotes:result.episodes?.length||0},
  classifier:i?{label:i.label,action:i.action,confidence:i.confidence,alternatives:i.alternatives,actions:i.actions,
   temporary:i.temporary,uncertain:i.uncertain,negated:i.negated,figurative:i.figurative,retain:i.retain}:null,
  decoderRequested:!!result.realize&&result.kind!=='unknown',confidence:result.confidence??null}
 Object.assign(audit.privateData,{normalized,topic:language.topic,evidence:trace.slice(0,12),classificationTokens:i?.tokens?.slice(0,64)})
 markRoute('decision')
}
function finishAudit(){
 if(!audit)return
 const a=audit,after=inventory(),last=chat.at(-1),reply=last?.role==='organism'?last.text:''
 markRoute('postprocessing')
 audit=null
 const delta=Object.fromEntries(Object.keys(after).map(k=>[k,after[k]-a.before[k]]))
 const repeated=!!reply&&chat.slice(-12,-1).some(x=>x.role==='organism'&&x.text===reply)
 const flags=[]
 if(!a.decision)flags.push('no-decision')
 if(a.decision?.kind==='unknown')flags.push('unanswered')
 if(repeated)flags.push('repeated-reply')
 if(!reply)flags.push('no-reply')
 if(delta.nativeTurns&&a.decision?.evidence.traceEntries===0)flags.push('decoder-without-evidence')
 if(a.input.punctuationOnly)flags.push('punctuation-only')
 log('turn_trace',{turn:a.turn,elapsedMs:+(performance.now()-a.at).toFixed(3),stages:a.steps,
  input:a.input,decision:a.decision,network:a.network,before:a.before,delta,
  output:{chars:reply.length,generated:!!delta.nativeTurns,repeated},flags,
  privateData:{...a.privateData,reply}})
}
function diagnostics(events){
 const turns=events.filter(x=>x.event==='turn_trace'),ms=turns.map(x=>x.elapsedMs).filter(Number.isFinite).sort((a,b)=>a-b)
 const counts=values=>{const out=Object.create(null);for(const k of values)out[k]=(out[k]||0)+1;return out}
 const percentile=p=>ms.length?ms[Math.ceil(ms.length*p)-1]:null
 return {schema:2,release:RELEASE,engine:engineAvailable?'wasm':'fallback',neuralEnabled,saveProtected,
  storage:db?'indexedDB':'volatile',eventLimit:MAX_LOG,eventsDropped:droppedLogs,
  retainedTurns:turns.length,sessionCount:new Set(events.map(x=>x.session)).size,
  outcomes:counts(turns.map(x=>x.decision?.kind||'unclassified')),flags:counts(turns.flatMap(x=>Array.isArray(x.flags)?x.flags:[])),
  networkAttempts:turns.filter(x=>x.network?.attempted).length,elapsedMs:{p50:percentile(.5),p95:percentile(.95),max:ms.at(-1)??null},
  current:inventory(),limits:{chat:MAX_CHAT,episodes:MAX_MEM,relationships:KNOW_LIMIT,notes:24},
  interpretation:'turn matches stimulus seq within session. Stage ms is elapsed since the previous mark. Scores are routing signals, not correctness estimates. Before and delta refer to worker state, not committed storage. The neural vocabulary is separate from the native decoder.'}
}
function exportEvent(l,full){
 if(full)return l
 const {privateData,text,token,message,stack,...safe}=l
 if(typeof safe.id==='string'&&safe.id.startsWith('proc:'))safe.id='proc'
 return safe
}
