import {readFileSync} from 'node:fs';
const core=readFileSync(new URL('../src/cognitive.js',import.meta.url),'utf8');
function benchmark(make){
 const now=()=>typeof performance!=='undefined'?performance.now():Date.now(),start=now();let checks=0;const groups={},check=(v,n,g='core')=>{if(!v)throw Error(g+': '+n);checks++;groups[g]=(groups[g]||0)+1;};
 const equal=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<1e-8*Math.max(1,Math.abs(a),Math.abs(b)):JSON.stringify(a)===JSON.stringify(b);
 let c=make(),cases=[
 ['calculate','2+3*4',14],['sum',[2,3,7],12],['product',[2,-3,4],-24],['mean',[2,3,7],4],['median',[9,2,1,4],3],['min',[9,-2,4],-2],['max',[9,-2,4],9],['range',[9,-2,4],11],['variance',[1,3],1],['stdev',[1,3],1],['square',-5,25],['double',-3,-6],['abs',-7,7],['round',-2.7,-3],['sqrt',81,9],['percent',{percent:25,value:80},20],['gcd',{a:48,b:18},6],['lcm',{a:12,b:18},36],['prime',97,true],['factorial',5,120],['fibonacci',10,55],['sort',[5,2,3],[2,3,5]],['unique',[5,2,5],[5,2]],['count',[],0],['frequency',['a','b','a'],[['a',2],['b',1]]],['intersection',{a:['a','b'],b:['b','c']},['b']],['union',{a:['a','b'],b:['b','c']},['a','b','c']],['difference',{a:['a','b'],b:['b','c']},['a']],['implies',{a:true,b:false},false],['xor',{a:true,b:false},true],['words','one two three',3],['reverse','abc','cba'],['palindrome','Never odd or even',true],['anagram',{a:'listen',b:'silent'},true],['levenshtein',{a:'kitten',b:'sitting'},3],['json-type','[1,2]','array'],['binary',13,'1101'],['hex',255,'ff'],['linear',{a:3,b:2,c:14},4],['density',{mass:12,volume:3},4],['velocity',{distance:100,time:20},5],['celsius',212,100],['fahrenheit',0,32],['days-between',{a:'2024-02-28',b:'2024-03-01'},2],['weekday','2024-02-29','Thursday'],['probability',{favorable:3,total:12},.25],['growth',{initial:100,rate:.1,periods:2},121],['classify',-2,'negative'],['verify-equal',{a:2,b:2},true],['plan-order',{tasks:['c','b','a'],dependencies:[['a','b'],['b','c']]},['a','b','c']],['knowledge-search','unknown',[]]];
 const run=(id,input)=>c.process('tool: '+id+' '+JSON.stringify(input));
 for(const [id,input,expected] of cases){const r=run(id,input);check(r.kind==='tool'&&equal(r.value,expected),id+' '+r.text,'catalog');}
 check(c.registry().length===cases.length,'all tools covered','catalog');
 check(c.registry().every(t=>t.input&&t.output&&t.cost>0&&t.capabilities.includes('local')&&t.reliability.attempts===1),'machine readable schemas and measured reliability','catalog');
 for(const [id,input] of [['calculate','2/0'],['calculate','globalThis.alert(1)'],['linear',{a:0,b:1,c:2}],['weekday','2024-02-30'],['prime',1e10],['plan-order',{tasks:['a','b'],dependencies:[['a','b'],['b','a']]}],['sum',[]],['union',{a:Array.from({length:80},(_,i)=>'a'+i),b:Array.from({length:80},(_,i)=>'b'+i)}]])check(run(id,input).kind==='error',id+' rejects invalid input','errors');
 check(c.process('tool: missing 2').kind==='error','unknown tool','errors');
 check(c.process('pipeline: mean | reverse: [1,2,3]').kind==='error','incompatible schema','errors');
 check(c.process('pipeline: sort | sort | sort | sort | sort | sort | sort | sort: [2,1]',null,{budget:16}).kind==='tool','bounded execution at exact budget','errors');
 const facts=[
 {subject:'zorb',rel:'type',value:'glimmer',negative:false,source:'a zorb is a glimmer',count:1},
 {subject:'glimmer',rel:'type',value:'widget',negative:false,source:'a glimmer is a widget',count:1},
 {subject:'widget',rel:'type',value:'artifact',negative:false,source:'a widget is an artifact',count:1}];
 c.syncFacts(facts);const q={kind:'yesno',subject:'zorb',rel:'type',value:'artifact',negative:false};
 let r=c.process('is a zorb an artifact?',q);check(r.kind==='inference'&&r.proof.dependencies.length===3,'unseen three-hop reasoning','graph');
 check(c.process('same',q,{reasoning:false})===null,'reasoning ablation','ablation');
 check(c.process('same',q,{graph:false})===null,'graph ablation','ablation');
 check(c.process('sum of 1,2,3',null,{tools:false}).kind==='unknown','tool ablation','ablation');
 check(c.process('rule: type=artifact => can=glow').kind==='teaching','new rule','graph');
 let can={kind:'yesno',subject:'zorb',rel:'can',value:'glow',negative:false};r=c.process('can a zorb glow?',can);check(r.kind==='inference'&&r.proof.dependencies.length===4,'category + learned rule chain','graph');
 check(c.process('rule: type=widget => can=not glow').kind==='teaching','competing rule','graph');check(c.process('can a zorb glow?',can).kind==='conflict','competing conclusions','graph');
 check(c.process('forget rule: type=widget => can=not glow').kind==='teaching','rule retraction','graph');check(c.process('can a zorb glow?',can).kind==='inference','retraction revises conclusion','graph');
 c.syncFacts([...facts,{...facts[1],negative:true,source:'a glimmer is not a widget'}]);check(c.process('same',q)===null,'contradiction blocks chain','graph');
 c.syncFacts(facts);check(c.process('same',q).kind==='inference','correction restores proof','graph');
 const before=c.snapshot().graph.edges.length;for(let i=0;i<10;i++)c.process('same',q);check(c.snapshot().graph.edges.length===before,'inferred outputs never inserted as facts','graph');
 const snap=JSON.parse(JSON.stringify(c.snapshot()));c=make(snap);check(c.process('same',q).kind==='inference','graph retention','graph');check(c.process('can a zorb glow?',can).kind==='inference','rule retention','graph');
 check(c.inspector().relations.every(f=>f.verification==='reported'&&f.provenance==='user report'),'source status and provenance','graph');
 c=make();const ex={tools:['sum','mean','square','double'],examples:[{input:[1,2],output:9},{input:[2,4,6],output:144},{input:[-2,5],output:9}]};
 const train='learn procedure: '+JSON.stringify(ex);check(c.process('skill: sum>square: [8,3]').kind==='unknown','skill not available before learning','learning');
 check(c.process(train,null,{budget:64,learning:false}).kind==='unknown'&&c.skills().length===0,'learning ablation','ablation');
 check(c.process(train,null,{budget:64,verification:false}).kind==='unknown'&&c.skills().length===0,'verification ablation','ablation');
 r=c.process(train,null,{budget:64});check(r.kind==='teaching'&&c.skills().length===1&&c.skills()[0].id==='sum>square','discover unique procedure from examples','learning');
 check(c.skills()[0].tests.passed===c.skills()[0].tests.total&&c.skills()[0].tests.total>=5,'held-out implementation variations','learning');
 check(c.process('skill: sum>square: [8,3]').value===121,'unseen skill execution','learning');
 check(c.process('skill: sum>square: [-8,2,3,4]').value===1,'unseen signed input','learning');
 c=make(c.snapshot());check(c.process('skill: sum>square: [5,6,7]').value===324,'learned procedure persistence','learning');
 const ambiguous={tools:['square','double'],examples:[{input:0,output:0},{input:2,output:4},{input:0,output:0}]};check(c.process('learn procedure: '+JSON.stringify(ambiguous),null,{budget:64}).kind==='error','duplicate training examples rejected','learning');
 check(c.process('double the square of the sum of 1,2,3').value===72,'recursive natural language plan','learning');
 c=make();const cold=c.process('average of 2,4,6'),coldCost=c.inspector().trace.cost;const warm=c.process('average of 3,6,9'),warmCost=c.inspector().trace.cost;
 check(cold.value===4&&warm.value===6&&warm.routeCached&&warmCost<coldCost,'learned route lowers measured reasoning cost','learning');
 c.process('average of 3,6,9',null,{routing:false});const ablatedCost=c.inspector().trace.cost;check(ablatedCost===coldCost,'route ablation restores lookup cost','ablation');
 const beforeCount=c.registry().find(t=>t.id==='mean').reliability.attempts;c.process('average of 3,6,9',null,{verification:false});check(c.registry().find(t=>t.id==='mean').reliability.attempts===beforeCount+1&&!c.inspector().trace.stages.some(x=>x.tool==='mean'&&x.status==='checked'),'verification ablation removes independent check','ablation');
 let seed=123456789;const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 const lat=[],generated=120;for(let i=0;i<generated;i++){const a=Array.from({length:3+next()%6},()=>next()%201-100),expected=a.reduce((x,y)=>x+y,0),t=now();const r=c.process('sum of '+a.join(','));lat.push(Math.max(0,now()-t));check(r.kind==='tool'&&r.value===expected,'generated unseen sample '+i,'unseen');}
 lat.sort((a,b)=>a-b);const size=JSON.stringify(c.snapshot()).length;
 const full=make();full.syncFacts(Array.from({length:768},(_,i)=>({subject:'node'+i,rel:'is',value:'blue',negative:false,source:'node'+i+' is blue',count:1})),true);
 const fullBytes=JSON.stringify(full.snapshot()).length;check(full.inspector().edges===768,'bounded knowledge graph','resources');
 check(fullBytes<1000000&&size<1000000,'serialized state budget','resources');
 return {checks,groups,toolCount:cases.length,generated,coldCost,warmCost,ablatedCost,latencyMs:{p50:lat[Math.floor(lat.length*.5)],p95:lat[Math.floor(lat.length*.95)],max:lat.at(-1)},clock:typeof performance!=='undefined'?'performance.now':'Date.now (ms resolution)',stateBytes:size,fullGraphBytes:fullBytes,elapsedMs:now()-start};
}
const result=new Function(core+'\nreturn ('+benchmark.toString()+')(s=>createCognitiveRuntime(s));')();
console.log(JSON.stringify(result,null,2));
