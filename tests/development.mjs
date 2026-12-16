import {readFileSync} from 'node:fs';
const foundation=readFileSync(new URL('../src/foundation.js',import.meta.url),'utf8');
function developmentBenchmark(make){
 const clock=()=>typeof performance!=='undefined'?performance.now():Date.now(),started=clock();let checks=0;const ok=(x,n)=>{if(!x)throw Error(n);checks++;};
 const heldOut=[['hiya, nice to meet you','social'],['much appreciated','social'],['catch you later','social'],['evening, friend','social'],['i am absolutely drained','affect'],['that makes me anxious','affect'],['feeling quite lonely at the moment','affect'],['ugh, this feels awful','affect'],["we don't need to learn anything today",'preference'],["i would prefer not to study right now",'preference'],['can we just chat instead','preference'],['no more exercises please','preference'],['a flern is a creature','assertion'],['the orb contains copper','assertion'],['my favorite food is soup','assertion'],['i live in a city','assertion'],['what could this be?','question'],['where did the train go?','question'],['is the moon visible?','question'],['how many items are there?','question'],['give me a list of options','request'],['could you explain the result','request'],['please check this calculation','request'],['compare these two things','request'],['actually, the answer is six','correction'],['no, that is incorrect','correction'],['i meant the second item','correction'],['correction: the box is empty','correction'],['maybe it will rain','uncertain'],['perhaps the answer is seven','uncertain'],['i am not sure about this','uncertain'],['i guess we could wait','uncertain']];
 const evaluate=f=>heldOut.filter(([text,label])=>f.assess(text).label===label).length;
 let f=make(),before=evaluate(f),curriculumBefore=f.score();ok(!f.summary().developed,'fresh untrained');ok(f.develop(),'development runs once');ok(!f.develop(),'no repeated development');const after=evaluate(f),curriculumAfter=f.score();
 ok(after>before&&after>=24,'held-out intent improvement');ok(curriculumAfter.correct>curriculumBefore.correct,'curriculum validation improvement');
 const prior=f.snapshot(),initial=f.assess('i am absolutely drained').label;ok(initial==='assertion','held-out error documented');
 const update=f.teach('i am so drained','affect');ok(update.accepted,'different supervised example accepted');ok(f.assess('i am absolutely drained').label==='affect','transfer to unseen variation');
 ok(f.score().correct>=curriculumAfter.correct,'validation not degraded');const adapted=evaluate(f);
 f=make(f.snapshot());ok(f.assess('i am absolutely drained').label==='affect','adapter persistence');ok(f.summary().canRollback,'rollback checkpoint persisted');
 const learned=f.snapshot();ok(f.rollback(),'rollback successful');ok(f.assess('i am absolutely drained').label===initial,'rollback restores actual prediction');
 f=make(learned);const noAdapter=make(prior);ok(noAdapter.assess('i am absolutely drained').label!==f.assess('i am absolutely drained').label,'incremental learning ablation');
 for(const text of ["we don't need to learn anything today","i feel awful","perhaps a thing is blue","the song is amazing lol"]){const r=f.decide(text,{claim:true});ok(!r.retain,'selective retention: '+text);}
 ok(f.decide('a novel object is a container',{claim:true}).action==='retain','ordinary assertion selectable');
 ok(f.decide('calculate 3+5',{tool:true}).action==='execute','tool competing action wins');
 ok(f.decide('what is the object?',{question:true,knownAnswer:true}).action==='retrieve','known information retrieval');
 ok(f.decide('can we just chat instead',{question:true}).action==='converse','preference overrides literal interrogative');
 f.settings({quiet:true});ok(!f.decide('a new vessel is a container',{claim:true}).retain,'quiet preference blocks implicit retention');f.settings({quiet:false});
 const testBefore=f.score().correct;let practiceTrials=0,practicePassed=0;for(let i=0;i<8;i++){const p=f.practice(1977+i,8);practiceTrials+=p.attempts;practicePassed+=p.passed;}
 ok(f.score().correct>=testBefore,'practice preserves validation');ok(f.assess('i am absolutely drained').label==='affect','practice retains correction');
 const latency=[];for(let i=0;i<256;i++){const x=['hey there','i would rather relax','a vessel is a container','what does the vessel contain?'][i%4],start=clock();f.decide(x,{claim:i%4===2,question:i%4===3});latency.push(Math.max(0,clock()-start));}
 const final=evaluate(f),summary=f.summary();ok(summary.predictionTrials>200,'prediction measured on subsequent classified acts');ok(summary.predictionCorrect/summary.predictionTrials>.8,'learned repeated transition pattern');ok(summary.associations<=192&&summary.active.length<=12&&f.context().length<=6,'bounded working memory');
 const saved=f.snapshot(),restored=make(saved);ok(restored.summary().predictionTrials===summary.predictionTrials,'predictive counters retained');ok(restored.context().length===f.context().length,'recent context retained');ok(restored.summary().active.length===summary.active.length,'activation state retained');
 ok(restored.settingsView().practice===false&&restored.settingsView().curiosity===false,'autonomy disabled by default');
 const bytes=JSON.stringify(saved).length;ok(bytes<200000,'foundation serialized budget');ok(saved.weights.length===3072&&saved.transitions.length===64,'bounded parameters');
 latency.sort((a,b)=>a-b);
 return {checks,heldOut:{before,after,adapted,extended:final,total:heldOut.length},curriculum:{before:curriculumBefore.correct,after:curriculumAfter.correct,total:curriculumAfter.total},transfer:{before:initial,after:'affect',training:'i am so drained',unseen:'i am absolutely drained'},practice:{trials:practiceTrials,correct:practicePassed},prediction:{correct:summary.predictionCorrect,total:summary.predictionTrials},bytes,parameters:summary.parameters,latencyMs:{p50:latency[128],p95:latency[243],max:latency.at(-1)},clock:typeof performance!=='undefined'?'performance.now':'Date.now (ms resolution)',elapsed:clock()-started};
}
console.log(JSON.stringify(new Function(foundation+'\nreturn ('+developmentBenchmark.toString()+')(s=>createFoundation(s));')(),null,2));
