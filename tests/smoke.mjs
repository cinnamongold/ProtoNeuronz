import { readFileSync } from 'node:fs';

function validate(s){
 const assert=(x,msg)=>{if(!x)throw Error(msg);};
 const ws=s.indexOf('WORKER=')+7,we=s.indexOf(';\nlet worker',ws);
 assert(ws>=7&&we>ws,'embedded worker boundary');
 const worker=JSON.parse(s.slice(ws,we)),ui=s.slice(s.indexOf('<script>')+8,s.lastIndexOf('</script>'));
 new Function(ui);new Function(worker);
 const ids=[...s.slice(0,s.indexOf('<script>')).matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert(new Set(ids).size===ids.length,'duplicate DOM IDs');
 for(const m of ui.slice(ui.indexOf('\nlet worker')).matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),'missing DOM target '+m[1]);
 assert(s.includes('font-size:17px!important')&&s.includes('visualViewport')&&s.includes('feDisplacementMap'),'mobile/refraction hooks');
 const output=[];
 const f=new Function('self','postMessage',worker+`\nreturn (()=>{
 let checks=0;const ok=(v,n)=>{if(!v)throw Error(n);checks++;};
 e={ticks:()=>12,state_size:()=>32,state_ptr:()=>0,memory:{buffer:new ArrayBuffer(32)},validate:()=>true,count:()=>160,set_cap:()=>{}};
 ok(CAPABILITIES.length===20,'twenty capabilities');ok(unlocked.length===0,'new brain locked');
 vocab=Array.from({length:120},(_,i)=>({t:'word'+i,n:1,b:0,w:new Float32Array(F)}));experience=2;discover(true);ok(unlocked.length===0,'no evidence');
 experience=80;const large=vocab;vocab=[];discover();ok(unlocked.length===0,'counts alone do not unlock');vocab=large;discover(true);ok(unlocked.length===0,'vocabulary alone does not unlock');unlocked=CAPABILITIES.map(c=>c[0]);
 const count=logs.length;discover(true);ok(logs.length===count,'no duplicate events');
 memories=[{ts:['hello','blue','world','?'],at:'2026-12-15',replays:1},{ts:['hello','green','world'],at:'2026-12-15',replays:0}];lastContext=['hello'];vocab.push({t:'hello',n:2,b:0,w:new Float32Array(F)});
 for(const [id] of CAPABILITIES)for(const query of ['hello blue','','absent']){const result=capabilityResult(id,query,{memories,vocab,logs,lastContext,tokens,lookup:lookupEpisodes});ok(Array.isArray(result)&&result.length>0&&result.every(x=>typeof x==='string'),'query '+id);}
 let rehearsal=0,stimuli=0,saves=0;learn=()=>rehearsal++;stimulate=()=>stimuli++;save=()=>saves++;for(const [id] of CAPABILITIES){runCapability({id,query:'hello blue'});ok(logs.at(-1).event==='capability_used','execute '+id);}
 ok(rehearsal>0&&stimuli>0&&saves===2,'neural actions');
 const snap=snapshot();ok(snap.version==='0.1.0'&&snap.unlocked.length===20,'persisted milestones');
 unlocked=[];restore(snap);ok(unlocked.length===20&&memories.length===2,'restore milestones');
 delete snap.unlocked;restore(snap);ok(unlocked.length===0&&vocab.length>0,'legacy migration');
 const events=logs.length;runCapability({id:CAPABILITIES[0][0],query:'hello'});ok(logs.length===events,'locked invocation');
 ok(lookupEpisodes(['blue'])[0].i===0,'index matching');ok(lookupEpisodes(['missing']).length===0,'empty match');ok(lookupEpisodes(['hello'],true)[0].i===0,'exclude new episode');
 memories.shift();memories.push({ts:['new'],at:'now',replays:0});ok(lookupEpisodes(['blue']).length===0&&lookupEpisodes(['new'])[0].i===1,'rotation rebuild');
 return {workerChecks:checks,capabilities:CAPABILITIES.length};
})();`);
 const result=f({},x=>output.push(x));
 assert(output.filter(x=>x.type==='capability_result').length===20,'all result messages');
 return {...result,domIds:ids.length,syntax:'passed',bindings:'passed'};
}
console.log(validate(readFileSync(new URL('../index.html', import.meta.url), 'utf8')));
