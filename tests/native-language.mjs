import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/native-language.js',import.meta.url),'utf8');
const ck=JSON.parse(readFileSync(new URL('../src/native-checkpoint.json',import.meta.url),'utf8'));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),worker=JSON.parse(html.slice(html.indexOf('WORKER=')+7,html.indexOf(';\nlet worker')));
if(worker.slice(worker.indexOf('/* PNZ_NATIVE_BEGIN */')+'/* PNZ_NATIVE_BEGIN */'.length,worker.indexOf('/* PNZ_NATIVE_END */')).trim()!==source.trim())throw Error('Native source embedding mismatch');
if(!worker.includes('const PNZ_NATIVE_CHECKPOINT='+JSON.stringify(ck)+';'))throw Error('Checkpoint embedding mismatch');
if(/(?:huggingface\.co|cdn\.jsdelivr\.net|SmolLM2|transformers@)/i.test(html))throw Error('External language dependency detected');
function nativeBenchmark(make,checkpoint){
 let checks=0;const ok=(v,n)=>{if(!v)throw Error(n);checks++;};
 const m=make(),data=[['social','greetings, friend','nice to meet you too.'],['affect','my shift was miserable','that sounds difficult.'],['preference','please stop asking me questions','we can leave some space.'],['assertion','the concert sounded unusual','what stands out about it?'],['question','are you a living being','no. i am a computer program.'],['request','tell me something about a rainy day','rain can change the mood of a place.'],['correction','that is not the point i was making','i may have misunderstood the context.'],['uncertain','maybe our first conclusion was mistaken','new evidence can change a conclusion.']];
 const before=m.evaluate(data),training=m.trainingData();m.load(checkpoint);const after=m.evaluate(data),validation=m.evaluate();
 ok(after.nll<before.nll,'native training reduces separate evaluation loss');ok(m.parameters===checkpoint.weights.length,'all weights from PNZ checkpoint');
 const tok=s=>String(s).toLowerCase().match(/[a-z]+(?:'[a-z]+)?|\d+|[.,?!;:]/g)||[],vocab=new Set(['<bos>','<eos>','<unk>',...training.flatMap(x=>tok(x[2]))]),counts=new Map(),totals=new Map();
 for(const row of training){let last='<bos>';for(const x of [...tok(row[2]),'<eos>']){const k=JSON.stringify([last,x]);counts.set(k,(counts.get(k)||0)+1);totals.set(last,(totals.get(last)||0)+1);last=x;}}
 let loss=0,n=0;for(const row of data){let last='<bos>';for(let x of [...tok(row[2]),'<eos>']){if(!vocab.has(x))x='<unk>';const p=((counts.get(JSON.stringify([last,x]))||0)+.1)/((totals.get(last)||0)+.1*vocab.size);loss-=Math.log(p);n++;last=x;}}
 const bigram=Math.exp(loss/n);
 const samples=data.map(([label,input],i)=>({input,output:m.generate(label,input,'',987+i)}));
 ok(samples.every(x=>x.output.length>0&&x.output.length<400),'bounded real token generation');
 const novel=samples.filter(x=>!training.some(r=>r[2]===x.output)).length;ok(novel>0,'at least one exact-nontraining output');
 const wrongContext=m.evaluate(data.map(([l,x,y],i)=>[data[(i+1)%data.length][0],x,y]));ok(Number.isFinite(wrongContext.nll),'context ablation measured');
 const target=[['affect','i feel tired','rest well.']],targetBefore=m.evaluate(target).nll,weightsBefore=JSON.stringify(m.checkpoint()),accepted=m.adapt(...target[0]),targetAfter=m.evaluate(target).nll;
 ok(accepted&&targetAfter<targetBefore,'supervised update reduces target prediction loss');ok(JSON.stringify(m.checkpoint())!==weightsBefore,'weights actually changed');ok(m.evaluate().nll<=validation.nll+.015,'validation bound retained');
 const adapted=m.checkpoint(),other=make();other.load(checkpoint);ok(JSON.stringify(other.checkpoint())===weightsBefore,'independent installation unchanged');other.load(adapted);ok(Math.abs(other.evaluate(target).nll-targetAfter)<1e-6,'adaptation persists exactly');
 m.load(checkpoint);ok(Math.abs(m.evaluate(target).nll-targetBefore)<1e-6,'rollback restores old prediction');
 ok(!m.adapt('social','hello','xyzzzzunknownword'),'unsupported new vocabulary rejected');let invalid=false;try{m.load({...checkpoint,weights:[]})}catch{invalid=true;}ok(invalid,'corrupt checkpoint rejected');
 const clock=()=>typeof performance!=='undefined'?performance.now():Date.now(),lat=[];for(let i=0;i<40;i++){const t=clock();m.generate(...data[i%data.length].slice(0,2),'',i+1);lat.push(clock()-t);}lat.sort((a,b)=>a-b);
 return {checks,parameters:m.parameters,vocabulary:m.vocabulary,trainingExamples:m.corpusSize,checkpointBytes:JSON.stringify(checkpoint).length,heldOut:{before,after,bigramPerplexity:bigram,wrongIntentPerplexity:wrongContext.perplexity},validation,samples,novelExactNonmatches:novel,adaptation:{targetBefore,targetAfter,validationBefore:validation.nll,validationAfter:other.evaluate().nll},generationMs:{p50:lat[20],p95:lat[38],max:lat[39],clock:typeof performance!=='undefined'?'performance.now':'Date.now'}};
}
console.log(JSON.stringify(new Function(source+'\nreturn ('+nativeBenchmark.toString()+')(nativeLanguage,arguments[0])')(ck),null,2));
