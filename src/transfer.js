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
 return {units:measures.filter(x=>!x.old).map(x=>x.source),claims:activeFacts().map(x=>x.source),notes:externalNotes.map(x=>x.title+' · '+x.at),trace};
}
async function integrate(text){
 const explicit=researchIntent(text);
 if(explicit)lastScale=null;
 const follow=/^(why|how do you know|explain that)[?.!]*$/i.test(text);
 if(!follow)trace=[];
 let result=explicit?await researchPublic(explicit):cachedResearch(text)||transfer(text,activeFacts())||cognitiveDialogue(text);
 const topic=lookupTopic(text)
 if(result.kind==='teaching'&&result.realize==='retain'&&result.facts?.length===1)
  result={...result,...connectReport(result.facts[0]),realize:null}
 if(topic&&['conversation','unknown'].includes(result.kind)){
  const cache=cachedResearch('what did you find about '+topic+'?'),related=relatedEvidence(topic);
  if(cache.kind==='research')result=cache;
  else if(related)result=related;
  else if(autoTopics&&researchAllowed&&publicTopics.has(topic))result=await researchPublic(topic);
  else if(publicTopics.has(topic)&&!researchAllowed)result={kind:'unknown',text:'I don’t know that yet. You can enable Wikipedia in the + menu.'};
 }
 if(result.facts?.length)trace=result.facts.map(f=>f.source||[f.subject,f.rel,f.value].join(' ')).filter(Boolean);
 else if(result.kind==='research')trace=result.text.split('\n').filter(x=>x.startsWith('https://'));
 else if(!trace.length||follow&&result.kind!=='grounded')trace=[];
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
