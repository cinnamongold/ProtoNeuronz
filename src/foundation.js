/* PNZ foundation v1. Original synthetic curriculum (CC0-1.0); no external corpus.
   Sparse hashed linear softmax + predictive transition learner. No generated text is used as training truth. */
function createFoundation(raw={}){
 raw=raw&&typeof raw==='object'?raw:{};
 const LABELS=['social','affect','preference','assertion','question','request','correction','uncertain'];
 const D=384,K=LABELS.length,MAX=48,VERSION=1;
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
 const words=s=>norm(s).match(/[\p{L}\p{N}]+(?:'[\p{L}]+)?|[?!.,]/gu)?.slice(0,96)||[];
 const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,1000000):0;
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
 const groups={social:['hello','hi','hey','hiya','thanks','thank','welcome','bye','goodnight','morning','evening','cheers','greetings','appreciate','yo'],
 affect:['feel','feeling','felt','happy','sad','tired','exhausted','excited','upset','worried','anxious','lonely','frustrated','angry','bored','funny','love','hate','hurts','rough','awful','great'],
 preference:['want','wish','prefer','rather','need','stop','avoid','skip','let','please','like','instead','enough','just','relax','chat','talk','learn','teach','practice','lesson','study','today'],
 question:['what','why','where','when','who','which','how','whether','does','do','did','can','could','would','is','are','will','?'],
 correction:['actually','correction','wrong','incorrect','mistake','meant','instead','no','not','false','revise'],
 uncertain:['maybe','perhaps','probably','possibly','guess','think','seems','suppose','might','unsure','uncertain','wonder','if'],
 request:['please','show','tell','explain','give','find','calculate','compute','check','compare','list','help','make','write','solve','remember','summarize'],
 negation:['not','never','no',"don't","doesn't","didn't","can't","won't","isn't","aren't","wouldn't","shouldn't","couldn't"],
 transient:['today','tonight','now','currently','temporarily','yesterday','tomorrow','week','moment','lately','recently','rn','right','sometimes'],
 self:['i','me','my','mine','we','us','our','you','your','yourself'],
 relation:['is','are','has','have','means','contains','before','after','above','below','causes','caused','leads','because','likes','lives'],
 figurative:['literally','lol','lmao','sarcasm','sarcastic','joking','kidding','metaphor','figuratively','as','if']
 };
 const memberships=new Map();for(const [g,list] of Object.entries(groups))for(const t of list){if(!memberships.has(t))memberships.set(t,[]);memberships.get(t).push(g);}
 function features(text){
  const t=words(text),f=new Map([[0,1]]);function add(s,v=1){const h=hash(s),i=1+h%(D-1);f.set(i,clamp((f.get(i)||0)+v*((h&1)?1:-1),-3,3));}
  for(let i=0;i<t.length;i++){const w=t[i];add('w:'+w,.7);if(i<3)add('start:'+i+':'+w,.8);if(i) add('b:'+t[i-1]+' '+w,.6);for(const g of memberships.get(w)||[]){add('group:'+g,.9);if(i<3)add('first:'+g,.5);}
   if(w.length>=5){add('suffix:'+w.slice(-3),.2);add('prefix:'+w.slice(0,3),.2);}}
  add('length:'+Math.min(5,Math.floor(t.length/3)),.7);
  if(t.some(x=>groups.negation.includes(x)))add('negated',1);if(t.includes('?'))add('question-mark',1.4);
  if(t.some(x=>groups.self.includes(x)))add('personal',.7);
  return [...f];
 }
 let weights=new Float32Array(K*D),transitions=new Float32Array(K*K);
 if(raw.version===VERSION&&Array.isArray(raw.weights)&&raw.weights.length===weights.length&&raw.weights.every(x=>finite(x)&&Math.abs(x)<=8))weights.set(raw.weights);
 if(raw.version===VERSION&&Array.isArray(raw.transitions)&&raw.transitions.length===transitions.length&&raw.transitions.every(x=>finite(x)&&x>=0&&x<=1000))transitions.set(raw.transitions);
 let developed=raw.version===VERSION&&raw.developed===true&&Array.isArray(raw.weights)&&raw.weights.length===weights.length&&raw.weights.every(x=>finite(x)&&Math.abs(x)<=8);
 let previous=Number.isInteger(raw.previous)&&raw.previous>=0&&raw.previous<K?raw.previous:-1,active=new Map(),taskTrials=count(raw.taskTrials),taskCorrect=Math.min(taskTrials,count(raw.taskCorrect)),turns=count(raw.turns),updates=count(raw.updates),predictionTrials=count(raw.predictionTrials),predictionCorrect=Math.min(predictionTrials,count(raw.predictionCorrect)),practiceCount=count(raw.practiceCount),practiceCorrect=Math.min(practiceCount,count(raw.practiceCorrect)),rejected=count(raw.rejected),revision=count(raw.revision),checkpoint=null,last=null;
 let preferences={curiosity:raw.preferences?.curiosity===true,practice:raw.preferences?.practice===true,quiet:raw.preferences?.quiet===true};
 let review=Array.isArray(raw.review)?raw.review.slice(-16).filter(x=>x&&typeof x.text==='string'&&LABELS.includes(x.label)).map(x=>({text:x.text.slice(0,400),label:x.label})):[];
 let associations=new Map(),recent=[];
 if(Array.isArray(raw.active))for(const item of raw.active.slice(-MAX)){if(Array.isArray(item)&&typeof item[0]==='string'&&finite(item[1])&&item[1]>0)active.set(item[0].slice(0,64),clamp(item[1],0,3));}
 if(Array.isArray(raw.associations))for(const item of raw.associations.slice(-192)){if(Array.isArray(item)&&item.length===3&&typeof item[0]==='string'&&typeof item[1]==='string'&&finite(item[2])&&item[2]>0){const a=item[0].slice(0,64),b=item[1].slice(0,64);associations.set(JSON.stringify([a,b]),{a,b,n:clamp(item[2],0,64)});}}
 if(Array.isArray(raw.recent))recent=raw.recent.slice(-6).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.text==='string').map(x=>({role:x.role,text:x.text.slice(0,400)}));
 const predict=(text,base=weights)=>{const f=features(text),z=new Array(K).fill(0);for(let k=0;k<K;k++)for(const [i,v] of f)z[k]+=base[k*D+i]*v;const m=Math.max(...z),p=z.map(x=>Math.exp(x-m)),s=p.reduce((a,b)=>a+b,0);return p.map(x=>x/s);};
 const winner=p=>p.reduce((a,b,i)=>b>p[a]?i:a,0);
 function train(text,label,rate=.12,base=weights){const y=LABELS.indexOf(label);if(y<0)return;const f=features(text),p=predict(text,base);for(let k=0;k<K;k++){const e=(Number(k===y)-p[k])*rate;for(const [i,v] of f){const n=k*D+i;base[n]=clamp(base[n]+e*v,-8,8);}}}
 // Separate original train and validation phrase families; neither contains benchmark sentences.
 const trainSet=[],validation=[];
 const add=(dest,label,patterns,terms=[''])=>{for(const p of patterns)for(const t of terms)dest.push({label,text:p.replaceAll('$',t)});};
 add(trainSet,'social',['hello $','hi there $','hey $','thanks for $','good morning $','see you later $','goodbye $','thank you $'],['friend','everyone','that','the help']);
 add(trainSet,'affect',['i feel $','i am $ right now','i have been feeling $','it makes me $','this is making me feel $','i felt $ earlier'],['sad','happy','tired','excited','worried','frustrated','lonely','angry']);
 add(trainSet,'preference',['i want to $','we do not need to $','let us $ instead','i would rather $','please stop trying to $','we can just $','i prefer to $','i do not want to $'],['talk','learn','study','practice','relax','chat','read','work']);
 add(trainSet,'assertion',['a $ is a thing','the $ is blue','a $ has a name','the $ contains water','a $ causes a change','the $ is before the marker','a $ is above the shelf'],['stone','plant','box','bird','object','container']);
 add(trainSet,'assertion',['my favorite color is $','my name is $','i live in $','i like $','i do not like $','i own a $'],['green','alden','a town','apples','music','blue']);
 add(trainSet,'question',['what is a $?','where is the $?','how does the $ work?','why is the $ there?','is the $ blue?','can the $ move?','when does the $ arrive?'],['stone','plant','box','bird','object','container']);
 add(trainSet,'request',['show me the $','please explain the $','tell me about the $','find the $','give me the $','help me understand the $','check the $'],['answer','result','problem','number','reason','meaning']);
 add(trainSet,'correction',['actually the $ is red','no the $ is not blue','correction the $ is large','that was wrong about the $','i meant the other $','the answer about the $ was incorrect'],['box','bird','plant','stone','number']);
 add(trainSet,'uncertain',['maybe the $ is blue','i think the $ might work','perhaps the $ is there','i am unsure about the $','the $ is probably missing','i guess the $ could move'],['object','answer','bird','box','plan']);
 add(validation,'social',['greetings $','cheers for $','good evening $','hey there $'],['pal','everyone']);
 add(validation,'affect',['i have felt $ today','feeling rather $','i am feeling $'],['exhausted','upset','anxious']);
 add(validation,'preference',['we would rather $','i need to $ instead','please just $','let us not $ today'],['relax','talk','practice']);
 add(validation,'assertion',['the $ has a handle','a $ is a container','the $ contains a key'],['jar','vessel','bag']);
 add(validation,'question',['which $ is here?','who has the $?','what does the $ contain?'],['jar','vessel','bag']);
 add(validation,'request',['compare the $','please list the $','show the $'],['items','results','options']);
 add(validation,'correction',['actually it is $','that was incorrect','no i meant $'],['green','large','small']);
 add(validation,'uncertain',['possibly the $ is missing','i am uncertain about the $','perhaps it seems $'],['green','large','small']);
 function score(data=validation,base=weights){let correct=0;const by={};for(const x of data){const y=winner(predict(x.text,base)),b=by[x.label]||(by[x.label]={correct:0,total:0});b.total++;if(LABELS[y]===x.label){b.correct++;correct++;}}return {correct,total:data.length,by};}
 function develop(){
  if(developed)return false;const before=score(),order=trainSet.slice();let seed=24681357;
  for(let epoch=0;epoch<9;epoch++){for(let i=order.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}for(const x of order)train(x.text,x.label,.065);}
  const after=score();if(after.correct<before.correct){weights.fill(0);return false;}developed=true;revision++;return true;
 }
 function teach(text,label){
  if(typeof text!=='string'||text.length>400||!LABELS.includes(label))return {accepted:false,reason:'invalid example'};
  develop();const before=score(),old=new Float32Array(weights),previousReview=review.slice(),oldPrediction=winner(predict(text));
  const protectedSet=review.filter(x=>norm(x.text)!==norm(text)),beforeReview=score(protectedSet);
  for(let pass=0;pass<5;pass++){train(text,label,.08);for(let i=pass;i<trainSet.length;i+=31)train(trainSet[i].text,trainSet[i].label,.025);for(const x of protectedSet)train(x.text,x.label,.025);}
  const after=score(),afterReview=score(protectedSet);
  if(after.correct<before.correct||afterReview.correct<beforeReview.correct||LABELS[winner(predict(text))]!==label){weights=old;rejected++;return {accepted:false,reason:'validation rollback',before:before.correct,after:after.correct};}
  if(LABELS[oldPrediction]===label&&previousReview.some(x=>norm(x.text)===norm(text)&&x.label===label)){weights=old;return {accepted:false,reason:'already learned'};}
  checkpoint={weights:Array.from(old),review:previousReview,revision};review=[...protectedSet,{text,label}].slice(-16);updates++;revision++;return {accepted:true,before:before.correct,after:after.correct};
 }
 function rollback(){if(!checkpoint)return false;weights=Float32Array.from(checkpoint.weights);review=checkpoint.review;checkpoint=null;revision++;return true;}
 if(raw.checkpoint&&Array.isArray(raw.checkpoint.weights)&&raw.checkpoint.weights.length===weights.length&&raw.checkpoint.weights.every(x=>finite(x)&&Math.abs(x)<=8)){checkpoint={weights:raw.checkpoint.weights.slice(),review:Array.isArray(raw.checkpoint.review)?raw.checkpoint.review.slice(-16).filter(x=>x&&typeof x.text==='string'&&LABELS.includes(x.label)).map(x=>({text:x.text.slice(0,400),label:x.label})):[],revision:count(raw.checkpoint.revision)};}
 function assess(text){const p=predict(text),rank=LABELS.map((label,i)=>({label,confidence:p[i]})).sort((a,b)=>b.confidence-a.confidence);const t=words(text);return {label:rank[0].label,confidence:rank[0].confidence,alternatives:rank.slice(0,3),negated:t.some(x=>groups.negation.includes(x)),temporary:t.some(x=>groups.transient.includes(x)),figurative:t.some(x=>['lol','lmao','sarcasm','sarcastic','joking','kidding','metaphor','figuratively'].includes(x)),personal:t.some(x=>groups.self.includes(x)),uncertain:t.some(x=>groups.uncertain.includes(x))||/\b(?:not sure|not certain|i doubt|could be|seems like)\b/.test(norm(text)),tokens:t};}
 function observe(text,interpretation){
  const label=LABELS.indexOf(interpretation.label);
  // Transition learning predicts the next classified conversational act, not ground truth about intent.
  if(previous>=0&&label>=0){const row=Array.from(transitions.slice(previous*K,(previous+1)*K));if(row.some(x=>x>0)){predictionTrials++;if(winner(row)===label)predictionCorrect++;}for(let k=0;k<K;k++)transitions[previous*K+k]*=.995;transitions[previous*K+label]=Math.min(1000,transitions[previous*K+label]+1);}
  previous=label;turns++;
  for(const [k,v] of active){const next=v*.62;if(next<.08)active.delete(k);else active.set(k,next);}
  const stop=new Set(['the','a','an','i','we','you','it','is','are','to','of','and','in','on','my','that','this','for','with','do','not','?','.',',','!']);
  const ts=[...new Set(interpretation.tokens.filter(t=>t.length>2&&!stop.has(t)))].slice(0,12);
  for(const t of ts)active.set(t,Math.min(3,(active.get(t)||0)+1));
  // Sparse co-occurrence exposures are associations, never semantic claims.
  if(!interpretation.temporary&&!interpretation.figurative&&!['social','affect','preference','uncertain'].includes(interpretation.label))for(let i=0;i<ts.length;i++)for(let j=i+1;j<Math.min(ts.length,i+4);j++){const [a,b]=[ts[i],ts[j]].sort(),k=JSON.stringify([a,b]),e=associations.get(k);if(e)e.n=Math.min(64,e.n+1);else associations.set(k,{a,b,n:1});}
  if(associations.size>192){const sorted=[...associations].sort((a,b)=>a[1].n-b[1].n);for(const [k] of sorted.slice(0,associations.size-192))associations.delete(k);}
  for(const e of associations.values())if(e.n>=2){if(ts.includes(e.a))active.set(e.b,Math.min(3,(active.get(e.b)||0)+.15));if(ts.includes(e.b))active.set(e.a,Math.min(3,(active.get(e.a)||0)+.15));}
  if(active.size>MAX){const a=[...active].sort((a,b)=>b[1]-a[1]).slice(0,MAX);active=new Map(a);}
  recent.push({role:'user',text:String(text).slice(0,400)});if(recent.length>6)recent.shift();last=interpretation;
 }
 function respond(text){recent.push({role:'assistant',text:String(text).slice(0,400)});if(recent.length>6)recent.shift();}
 function decide(text,evidence={}){
  develop();const a=assess(text),p=Object.fromEntries(a.alternatives.map(x=>[x.label,x.confidence])),hasQuestion=evidence.question===true&&!evidence.interpersonal&&!['preference','affect','social'].includes(a.label),explicit=evidence.explicit===true;
  const durable=!!evidence.claim&&!evidence.subjective&&!a.temporary&&!a.figurative&&!a.uncertain&&(evidence.personalFact||(!['uncertain','affect','social','preference','request'].includes(a.label)))&&!(a.personal&&a.label==='preference'&&!evidence.personalFact);
  const actions=[
   {id:'execute',score:evidence.tool?10:-10},
   {id:'retrieve',score:evidence.knownAnswer?9:hasQuestion?3.8+(p.question||0):-10},
   {id:'revise',score:explicit&&evidence.correction?9.5:evidence.correction&&durable?7:-10},
   {id:'retain',score:explicit?9:evidence.lesson&&evidence.claim?8:durable&&!preferences.quiet?3.3+(p.assertion||0)+(evidence.personalFact?.6:0):-10},
   {id:'converse',score:2.8+(p.social||0)+(p.affect||0)+(p.preference||0)+(a.temporary?.6:0)+(a.figurative?.9:0)},
   {id:'clarify',score:hasQuestion&&!evidence.knownAnswer?3.2+(1-a.confidence)*.5:1+(p.uncertain||0)}
  ].sort((a,b)=>b.score-a.score);
  const result={...a,action:actions[0].id,actions,retain:durable&&actions[0].id==='retain'};
  observe(text,result);return result;
 }
 function practice(seed=123,rounds=8){
  develop();rounds=clamp(count(rounds),1,16);let passed=0,attempts=0;const old=new Float32Array(weights),before=score(),beforeReview=score(review);
  // Sample independently labeled curriculum tasks; use validation only for rollback, never for gradient updates.
  for(let i=0;i<rounds;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=trainSet[seed%trainSet.length];attempts++;if(LABELS[winner(predict(x.text))]===x.label)passed++;else train(x.text,x.label,.035);}
  const after=score(),afterReview=score(review);if(after.correct<before.correct||afterReview.correct<beforeReview.correct){weights=old;rejected++;return {attempts,passed,rolledBack:true,before:before.correct,after:after.correct};}
  if(weights.some((v,i)=>v!==old[i])){checkpoint={weights:Array.from(old),review:review.slice(),revision};revision++;updates++;}
  practiceCount+=attempts;practiceCorrect+=passed;return {attempts,passed,rolledBack:false,before:before.correct,after:after.correct};
 }
 function settings(v){for(const k of Object.keys(preferences))if(typeof v?.[k]==='boolean')preferences[k]=v[k];return {...preferences};}
 function recordTasks(trials,correct){taskTrials=Math.min(1000000,taskTrials+count(trials));taskCorrect=Math.min(taskTrials,taskCorrect+count(correct));}
 function settingsView(){return {...preferences};}
 function summary(){return {developed,parameters:weights.length+transitions.length,revision,turns,updates,rejected,predictionTrials,predictionCorrect,practiceCount,practiceCorrect,taskTrials,taskCorrect,associations:associations.size,active:[...active].sort((a,b)=>b[1]-a[1]).slice(0,12),preferences:{...preferences},last:last?{label:last.label,confidence:last.confidence,action:last.action,alternatives:last.alternatives,actions:last.actions}:null,canRollback:!!checkpoint};}
 function snapshot(){return {version:VERSION,developed,weights:Array.from(weights),transitions:Array.from(transitions),turns,updates,predictionTrials,predictionCorrect,practiceCount,practiceCorrect,taskTrials,taskCorrect,rejected,revision,preferences:{...preferences},review:review.slice(),checkpoint,previous,active:[...active],associations:[...associations.values()].map(e=>[e.a,e.b,e.n]),recent:recent.slice()};}
 return {develop,assess,decide,teach,rollback,practice,score,summary,snapshot,settings,settingsView,recordTasks,respond,context:()=>recent.slice(),labels:LABELS.slice()};
}