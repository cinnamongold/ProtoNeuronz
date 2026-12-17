// One hidden layer over sparse context features. The action itself is
// masked, so new routines share the same detector as familiar operations.
function intentFeatures(frame){
 const words=frame.match(/[\p{L}\p{N}'-]+|[^\s]/gu)||[]
 const tokens=['^',...words,'$'],set=new Set(['bias'])
 const pos=tokens.indexOf('@')
 for(let i=0;i<tokens.length;i++){
  set.add('w'+tokens[i])
  if(i)set.add('b'+tokens[i-1]+' '+tokens[i])
  if(Math.abs(i-pos)<=3)set.add((i-pos)+':'+tokens[i])
 }
 set.add('tail'+Math.min(4,tokens.length-pos-2))
 set.add('head'+Math.min(5,pos))
 return [...set]
}
function intentNet(model){
 const {features,hidden,labels,weights}=model
 const ids=new Map(features.map((s,i)=>[s,i]))
 const offset=hidden*ids.size
 function forward(frame){
  const keys=intentFeatures(frame),active=keys.map(k=>ids.get(k)).filter(i=>i!==undefined)
  const state=new Float64Array(hidden)
  for(const i of active)for(let j=0;j<hidden;j++)state[j]+=weights[i*hidden+j]
  for(let j=0;j<hidden;j++)state[j]=Math.tanh(state[j])
  const scores=labels.map((_,i)=>state.reduce((sum,x,j)=>sum+x*weights[offset+i*hidden+j],0))
  return {scores,state,active,keys}
 }
 function probabilities(scores){
  const max=Math.max(...scores),p=scores.map(x=>Math.exp(x-max)),total=p.reduce((a,b)=>a+b,0)
  return p.map(x=>x/total)
 }
 function train(frame,label,rate){
  const {active,state,scores}=forward(frame),p=probabilities(scores)
  for(let j=0;j<hidden;j++){
   let delta=0
   for(let k=0;k<p.length;k++){
    const error=Number(labels[k]===label)-p[k],index=offset+k*hidden+j
    delta+=error*weights[index]
    weights[index]+=rate*error*state[j]
   }
   for(const i of active)weights[i*hidden+j]+=rate*delta*(1-state[j]*state[j])
  }
 }
 return {train,predict:frame=>probabilities(forward(frame).scores)}
}
// Runtime. Only local operations are considered. No generated or fetched
// text is ever passed to the action executor.
const intentBrain=intentNet(intentModel)
let intentSeq=0,intentLessons=[],intentCandidate=null
function restoreIntent(rows){
 intentCandidate=null
 intentLessons=Array.isArray(rows)?rows.filter(r=>Array.isArray(r)&&typeof r[0]==='string'&&r[0].includes('@')&&r[0].length<=300&&[0,1].includes(r[1])).slice(-64):[]
}
function teachIntent(label){
 if(!intentCandidate||![0,1].includes(label))return false
 const {frame}=intentCandidate
 intentLessons=intentLessons.filter(r=>r[0]!==frame).slice(-63)
 intentLessons.push([frame,label])
 intentCandidate=null
 return true
}
function predictInstruction(frame){
 const scores=intentBrain.predict(frame)
 // Local examples form an associative layer over the network. Compare
 // masked contexts so one correction transfers to other actions.
 const keys=new Set(intentFeatures(frame))
 let similarity=0,example
 for(const [other,label] of intentLessons){
  const features=intentFeatures(other)
  const overlap=features.filter(k=>keys.has(k)).length
  const score=overlap/(keys.size+features.length-overlap)
  if(score>=similarity){similarity=score;example=label}
 }
 if(similarity>.72){
  const weight=Math.min(1,(similarity-.72)/.28)
  return scores.map((p,i)=>p*(1-weight)+Number(i===example)*weight)
 }
 return scores
}
function detectInstruction(text){
 intentCandidate=null
 if(text.length>300||/[@#]/.test(text))return
 const clean=text.replace(/[“”"]/g,' ').replace(/([,:])/g,' $1 ').replace(/\s+/g,' ').trim()
 const words=clean.split(' ')
 if(words.length>48)return
 const spans=[]
 // Parse operands independently of the intent prediction. Keep the longest
 // valid sequence and refuse to drop unsupported trailing steps.
 for(let i=0;i<words.length;i++){
  for(let j=words.length;j>i;j--){
   const target=words.slice(i,j).join(' ').replace(/ ,/g,',')
   const steps=motionPlan(target)
   if(steps){spans.push({i,j,target,steps});break}
  }
 }
 if(!spans.length){
  if(lastMotion&&intentBrain.predict(clean)[4]>.94&&words.every(w=>intentModel.features.includes('w'+w)))return {repeat:true,steps:lastMotion,target:clean}
  return
 }
 const {i,j,target,steps}=spans[0]
 const prefix=words.slice(0,i),suffix=words.slice(j)
 const frame=[...prefix,'@',...suffix].join(' ')
 const scores=predictInstruction(frame)
 let best=0,name,definitionBody
 // Look past an existing routine name when it is being redefined.
 for(const span of spans.filter(s=>s===spans[0]||words[s.i-1]===',').slice(0,4)){
  for(let a=0;a<span.i;a++)for(let b=a+1;b<=Math.min(span.i,a+6);b++){
   const candidate=words.slice(a,b).join(' ')
   if(!/^[a-z][a-z0-9 -]{0,39}$/.test(candidate))continue
   const context=[...words.slice(0,a),'#',...words.slice(b,span.i),'@',...words.slice(span.j)].join(' ')
   const score=intentBrain.predict(context)[2]
   if(score>best){best=score;name=candidate;definitionBody=words.slice(span.i).join(' ').replace(/ ,/g,',')}
  }
 }
 const body=words.slice(i).join(' ').replace(/ ,/g,',')
 const remainder=body.slice(target.length)
 const uncertain=remainder.split(motionSeparator)[0]===''&&!!remainder
 const def=best>.94&&best>scores[1]
 const edit=scores[3]>.85&&(pendingRoutine||lastRoutine)
 const run=scores[1]>.78&&!uncertain
 if(audit)audit.instruction={scores:scores.map(x=>+x.toFixed(3)),definition:+best.toFixed(3),complete:!uncertain,examples:intentLessons.length}
 if(def||edit)return {lesson:[null,def?name:edit.name,def?definitionBody:body]}
 if(!uncertain&&frame!=='@')intentCandidate={frame,run,steps}
 if(run)return {target,steps}
 if(uncertain&&scores[1]>.5)return {incomplete:true}
}

// Reuse the same learned request boundary around numerical expressions.
// Only the expression is handed to the existing local arithmetic evaluator.
function embeddedCalculation(input){
 const text=clauseText(input)
 if(text.length>300||/[@#]/.test(text))return
 const matches=[...text.matchAll(/\d+(?:\.\d+)?(?:\s*[+*/^-]\s*\d+(?:\.\d+)?)+/g)]
 if(matches.length!==1)return
 const {0:expr,index}=matches[0]
 const frame=(text.slice(0,index)+'@'+text.slice(index+expr.length)).trim()
 if(frame==='@'||/[\d+*/()^-]/.test(frame))return
 const scores=predictInstruction(frame)
 if(audit)audit.instruction={scores:scores.map(x=>+x.toFixed(3)),examples:intentLessons.length,operand:'arithmetic'}
 if(scores[1]>.78)return expr
}
