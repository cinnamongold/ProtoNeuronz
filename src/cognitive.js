/* Local, bounded, side-effect-free tool catalog. */
function pnzTools(){
 const map=new Map(),index=new Map(),N={type:'number'},S={type:'string'},B={type:'boolean'},A={type:'any'};
 const arr=(items,min=0)=>({type:'array',items,min,max:128}),obj=properties=>({type:'object',properties}),L=arr(N,1),T=arr(S),P=obj({a:N,b:N}),Q=obj({a:S,b:S});
 const finite=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e100;
 function valid(x,s,d=0){if(d>6)return false;switch(s.type){case 'number':return finite(x);case 'string':return typeof x==='string'&&x.length<=1500;case 'boolean':return typeof x==='boolean';case 'array':return Array.isArray(x)&&x.length>=s.min&&x.length<=s.max&&x.every(y=>valid(y,s.items,d+1));case 'object':return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===Object.keys(s.properties).length&&Object.keys(s.properties).every(k=>Object.hasOwn(x,k)&&valid(x[k],s.properties[k],d+1));case 'any':return x===null||finite(x)||typeof x==='boolean'||(typeof x==='string'&&x.length<=1500)||(Array.isArray(x)&&x.length<=128&&x.every(y=>valid(y,A,d+1)))|| (!!x&&typeof x==='object'&&Object.keys(x).length<=64&&Object.keys(x).every(k=>k.length<=100&&valid(x[k],A,d+1)));default:return false;}}
 const eq=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b)):JSON.stringify(a)===JSON.stringify(b);
 const words=s=>String(s).toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean);
 function reg(id,domain,description,input,output,aliases,run,reference=null,cost=1,verify=null){const t={id,domain,description,input,output,cost,aliases,capabilities:['local','pure'],run,reference,verify};map.set(id,t);for(const w of new Set(words([id,domain,...aliases].join(' ')))){if(!index.has(w))index.set(w,new Set());index.get(w).add(id);}}
 const sum=a=>a.reduce((s,x)=>s+x,0),sort=a=>a.slice().sort((a,b)=>a-b),mean=a=>sum(a)/a.length,median=a=>{const b=sort(a);return (b[Math.floor((b.length-1)/2)]+b[Math.ceil((b.length-1)/2)])/2;},variance=a=>{const m=mean(a);return mean(a.map(x=>(x-m)**2));};
 function expression(s){if(s.length>240)throw Error('Expression too long');const t=s.match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[()+\-*/%^]/gi)||[];if(t.join('')!==s.replace(/\s/g,''))throw Error('Unsupported expression');let i=0,d=0;const p={'+':1,'-':1,'*':2,'/':2,'%':2,'^':4};function atom(){if(++d>24)throw Error('Too deeply nested');let x=t[i++],v;if(x==='('){v=parse(0);if(t[i++]!==')')throw Error('Missing parenthesis');}else if(x==='+'||x==='-')v=parse(3)*(x==='-'?-1:1);else if(x&&/^\d/.test(x))v=Number(x);else throw Error('Expected number');d--;return v;}function parse(m){let a=atom();while(i<t.length&&p[t[i]]>=m){let op=t[i++],b=parse(p[op]+(op==='^'?0:1));a=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?a/b:op==='%'?a%b:a**b;if(!finite(a))throw Error('Invalid or oversized result');}return a;}const v=parse(0);if(i!==t.length||!finite(v))throw Error('Invalid expression');return v;}
 function gcd(a,b){if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||Math.max(Math.abs(a),Math.abs(b))>1e9)throw Error('Integers up to 1e9 required');a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a;}
 reg('calculate','math','Bounded arithmetic expression',S,N,['compute','arithmetic'],expression);
 reg('sum','statistics','Sum of a list',L,N,['sum','total','add'],sum,a=>{let n=0;for(let i=a.length-1;i>=0;i--)n+=a[i];return n;});
 reg('product','math','Product of a list',L,N,['product','multiply'],a=>a.reduce((x,y)=>x*y,1),a=>{let n=1;for(let i=a.length-1;i>=0;i--)n*=a[i];return n;});
 reg('mean','statistics','Arithmetic mean',L,N,['mean','average'],mean,a=>a.reduce((s,x)=>s+x/a.length,0));
 reg('median','statistics','Median of list',L,N,['median'],median,a=>{const b=[];for(const x of a){let i=0;while(i<b.length&&b[i]<x)i++;b.splice(i,0,x);}return (b[Math.floor((b.length-1)/2)]+b[Math.ceil((b.length-1)/2)])/2;},2);
 reg('min','statistics','Minimum',L,N,['min','minimum','smallest'],a=>Math.min(...a),a=>a.reduce((x,y)=>x<y?x:y));
 reg('max','statistics','Maximum',L,N,['max','maximum','largest'],a=>Math.max(...a),a=>a.reduce((x,y)=>x>y?x:y));
 reg('range','statistics','Maximum minus minimum',L,N,['range','spread'],a=>Math.max(...a)-Math.min(...a),a=>sort(a).at(-1)-sort(a)[0]);
 reg('variance','statistics','Population variance',L,N,['variance'],variance,null,2);
 reg('stdev','statistics','Population standard deviation',L,N,['stdev','standard deviation'],a=>Math.sqrt(variance(a)),null,2);
 reg('square','math','Square a number',N,N,['square','squared'],x=>x*x,x=>x**2);
 reg('double','math','Double a number',N,N,['double','twice'],x=>x*2,x=>x+x);
 reg('abs','math','Absolute value',N,N,['absolute','absolute value'],Math.abs,x=>x<0?-x:x);
 reg('round','math','Round to nearest integer',N,N,['round'],Math.round,x=>Math.floor(x+.5));
 reg('sqrt','math','Principal square root',N,N,['sqrt','square root'],Math.sqrt,null,1,(a,b)=>b>=0&&eq(b*b,a));
 reg('percent','math','Percent of a value',obj({percent:N,value:N}),N,['percent','percentage'],a=>a.percent*a.value/100,null,1,(a,b)=>eq(b,a.value/100*a.percent));
 reg('gcd','math','Greatest common divisor',P,N,['gcd'],a=>gcd(a.a,a.b));
 reg('lcm','math','Least common multiple',P,N,['lcm'],a=>{let g=gcd(a.a,a.b);return g?Math.abs(a.a/g*a.b):0;});
 reg('prime','math','Primality up to 1e9',N,B,['prime'],n=>{if(!Number.isSafeInteger(n)||Math.abs(n)>1e9)throw Error('Integer up to 1e9 required');if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true;},null,4);
 reg('factorial','math','Factorial 0–50',N,N,['factorial'],n=>{if(!Number.isInteger(n)||n<0||n>50)throw Error('Integer 0–50 required');let r=1;for(let i=2;i<=n;i++)r*=i;return r;},null,2);
 reg('fibonacci','math','Fibonacci 0–78',N,N,['fibonacci'],n=>{if(!Number.isInteger(n)||n<0||n>78)throw Error('Integer 0–78 required');let a=0,b=1;for(let i=0;i<n;i++)[a,b]=[b,a+b];return a;},null,2);
 reg('sort','patterns','Sort numbers',L,L,['sort','order'],sort,a=>{let b=[];for(const x of a){let i=0;while(i<b.length&&b[i]<=x)i++;b.splice(i,0,x);}return b;},2);
 reg('unique','patterns','Deduplicate numbers',L,L,['unique','deduplicate'],a=>[...new Set(a)],a=>a.filter((x,i)=>a.indexOf(x)===i));
 reg('count','statistics','Count list entries',arr(A),N,['count','length'],a=>a.length,a=>a.reduce(n=>n+1,0));
 reg('frequency','statistics','String frequency table',T,A,['frequency','histogram'],a=>[...new Set(a)].map(x=>[x,a.filter(y=>y===x).length]),null,2);
 reg('intersection','logic','Common strings',obj({a:T,b:T}),T,['intersection','common'],a=>[...new Set(a.a.filter(x=>a.b.includes(x)))]);
 reg('union','logic','Union of two lists',obj({a:T,b:T}),T,['union'],a=>[...new Set([...a.a,...a.b])]);
 reg('difference','logic','Set difference',obj({a:T,b:T}),T,['difference'],a=>[...new Set(a.a.filter(x=>!a.b.includes(x)))]);
 reg('implies','logic','Material implication',obj({a:B,b:B}),B,['implies','implication'],a=>!a.a||a.b);
 reg('xor','logic','Exclusive OR',obj({a:B,b:B}),B,['xor'],a=>a.a!==a.b);
 reg('words','language','Count words',S,N,['words','word count'],a=>a.trim()?a.trim().split(/\s+/).length:0);
 reg('reverse','language','Reverse Unicode code points',S,S,['reverse'],a=>Array.from(a).reverse().join(''));
 reg('palindrome','language','Test palindrome',S,B,['palindrome'],a=>{const x=a.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');return !!x&&x===Array.from(x).reverse().join('');});
 reg('anagram','language','Test anagram',Q,B,['anagram'],a=>{const f=x=>Array.from(x.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')).sort().join('');return f(a.a)===f(a.b);});
 reg('levenshtein','language','Edit distance (128 characters each)',Q,N,['levenshtein','edit distance'],a=>{if(a.a.length>128||a.b.length>128)throw Error('Text too long');let r=Array.from({length:a.b.length+1},(_,i)=>i);for(let i=1;i<=a.a.length;i++){let n=[i];for(let j=1;j<=a.b.length;j++)n[j]=Math.min(r[j]+1,n[j-1]+1,r[j-1]+(a.a[i-1]===a.b[j-1]?0:1));r=n;}return r.at(-1);},null,4);
 reg('json-type','programming','Parse JSON root type',S,S,['json','parse json'],a=>{let x=JSON.parse(a);return x===null?'null':Array.isArray(x)?'array':typeof x;});
 for(const [id,base] of [['binary',2],['hex',16]])reg(id,'programming','Convert nonnegative integer to base '+base,N,S,[id],n=>{if(!Number.isSafeInteger(n)||n<0)throw Error('Nonnegative safe integer required');return n.toString(base);});
 reg('linear','math','Solve ax+b=c',obj({a:N,b:N,c:N}),N,['linear','solve'],a=>{if(!a.a)throw Error('No unique solution');return (a.c-a.b)/a.a;},null,2,(a,b)=>eq(a.a*b+a.b,a.c));
 reg('density','science','Mass divided by volume',obj({mass:N,volume:N}),N,['density'],a=>{if(a.mass<0||a.volume<=0)throw Error('Invalid quantities');return a.mass/a.volume;},null,1,(a,b)=>eq(b*a.volume,a.mass));
 reg('velocity','science','Distance divided by time',obj({distance:N,time:N}),N,['speed','velocity'],a=>{if(a.distance<0||a.time<=0)throw Error('Invalid quantities');return a.distance/a.time;},null,1,(a,b)=>eq(b*a.time,a.distance));
 reg('celsius','science','Fahrenheit to Celsius',N,N,['fahrenheit to celsius'],a=>(a-32)*5/9,null,1,(a,b)=>eq(b*9/5+32,a));
 reg('fahrenheit','science','Celsius to Fahrenheit',N,N,['celsius to fahrenheit'],a=>a*9/5+32,null,1,(a,b)=>eq((b-32)*5/9,a));
 function date(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Expected ISO date');const t=Date.parse(s+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==s)throw Error('Invalid date');return t;}
 reg('days-between','time','Signed days between ISO dates',Q,N,['days between','date difference'],a=>(date(a.b)-date(a.a))/86400000);
 reg('weekday','time','Weekday of ISO date',S,S,['weekday'],a=>['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(date(a)).getUTCDay()]);
 reg('probability','statistics','Equally likely outcome probability',obj({favorable:N,total:N}),N,['probability'],a=>{if(a.total<=0||a.favorable<0||a.favorable>a.total)throw Error('Invalid outcomes');return a.favorable/a.total;});
 reg('growth','simulation','Compound growth',obj({initial:N,rate:N,periods:N}),N,['compound growth','simulation'],a=>{if(!Number.isInteger(a.periods)||a.periods<0||a.periods>1000||a.rate< -1)throw Error('Invalid parameters');return a.initial*(1+a.rate)**a.periods;},null,2);
 reg('classify','patterns','Classify numeric sign',N,S,['classify','sign'],a=>a===0?'zero':a>0?'positive':'negative');
 reg('verify-equal','verification','Numeric equality within tolerance',P,B,['verify','equal','compare'],a=>eq(a.a,a.b));
 reg('plan-order','planning','Topological task ordering',obj({tasks:T,dependencies:arr({type:'array',items:S,min:2,max:2})}),T,['plan','dependencies','topological'],a=>{let todo=new Set(a.tasks),done=new Set(),out=[];if(todo.size!==a.tasks.length||a.dependencies.some(([x,y])=>!todo.has(x)||!todo.has(y)))throw Error('Invalid dependencies');while(todo.size){let ready=[...todo].filter(x=>a.dependencies.every(([b,c])=>c!==x||done.has(b)));if(!ready.length)throw Error('Cyclic dependencies');for(const x of ready){todo.delete(x);done.add(x);out.push(x);}}return out;},null,4,(a,b)=>b.length===a.tasks.length&&a.tasks.every(x=>b.includes(x))&&a.dependencies.every(([x,y])=>b.indexOf(x)<b.indexOf(y)));
 function search(q,limit=8){const scores=new Map();for(const w of words(q))for(const id of index.get(w)||[])scores.set(id,(scores.get(id)||0)+1);return [...scores].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,limit).map(([id])=>map.get(id));}
 return {map,valid,eq,search,reg,schemas:{N,S,B,A,L,T,P,Q}};
}

/* Sparse, source-linked graph. Direct reports and inference are never conflated. */
function pnzGraph(raw={}){
 const max=768,maxRules=64,edges=new Map(),subjects=new Map(),rules=new Map(),ruleIndex=new Map(),notices=[];
 const now=()=>new Date().toISOString(),str=(v,n)=>typeof v==='string'?v.slice(0,n):'',norm=v=>String(v??'').toLowerCase().trim().replace(/\s+/g,' '),key=f=>JSON.stringify([f.subject,f.rel,f.value,!!f.negative]),rk=f=>JSON.stringify([f.rel,f.value,!!f.negative]);
 function clean(f){if(!f||typeof f.subject!=='string'||typeof f.rel!=='string'||typeof f.value!=='string'||typeof f.negative!=='boolean')return null;const subject=norm(f.subject).slice(0,160),rel=norm(f.rel).slice(0,40),value=norm(f.value).slice(0,160);if(!subject||!rel||!value)return null;return {subject,rel,value,negative:f.negative,source:str(f.source,420),provenance:'user report',verification:'reported',confidence:.65,relevance:Number.isFinite(f.relevance)?Math.max(0,Math.min(1,f.relevance)):.5,reinforcement:Math.max(1,Math.min(100000,Number.isSafeInteger(f.reinforcement??f.count)?f.reinforcement??f.count:1)),lastAccess:str(f.lastAccess,40),at:str(f.at,40)||now(),dependencies:[],superseded:!!f.superseded};}
 function put(f){const k=key(f);edges.set(k,f);if(!subjects.has(f.subject))subjects.set(f.subject,new Set());subjects.get(f.subject).add(k);}
 function del(k){const f=edges.get(k);if(!f)return;const a=subjects.get(f.subject);a?.delete(k);if(!a?.size)subjects.delete(f.subject);edges.delete(k);}
 function notify(t){notices.push(t.slice(0,180));if(notices.length>8)notices.shift();}
 for(const f of (Array.isArray(raw.edges)?raw.edges:[]).slice(-max)){const v=clean(f);if(v)put(v);}
 function sync(facts,silent=false){
  const incoming=new Map();for(const f of (Array.isArray(facts)?facts:[]).slice(-max)){const v=clean(f);if(v){const k=key(v);if(!incoming.has(k)||!v.superseded)incoming.set(k,v);}}
  for(const [k,old] of edges){const v=incoming.get(k);if((!v||v.superseded)&&!old.superseded){old.superseded=true;if(!silent)notify('Knowledge revised: '+old.subject+' · '+old.rel);}}
  for(const [k,v] of incoming){const old=edges.get(k);if(old){if(!silent&&!v.superseded&&(old.superseded||old.reinforcement!==v.reinforcement))notify('Evidence updated: '+v.subject+' · '+v.rel);old.superseded=v.superseded;old.reinforcement=v.reinforcement;old.source=v.source;old.at=v.at;}
   else{put(v);if(!silent&&!v.superseded)notify('Learned relationship: '+v.subject+' · '+v.rel+' · '+v.value);}}
  while(edges.size>max){const a=[...edges];a.sort((x,y)=>Number(y[1].superseded)-Number(x[1].superseded)||x[1].reinforcement-y[1].reinforcement||x[1].at.localeCompare(y[1].at));del(a[0][0]);}
 }
 function get(s,rel=''){return [...(subjects.get(s)||[])].map(k=>edges.get(k)).filter(f=>f&&!f.superseded&&(!rel||f.rel===rel));}
 function opposite(f){return edges.get(key({...f,negative:!f.negative}));}
 function conflicting(f){const x=opposite(f);if(x&&!x.superseded)return true;if(!f.negative&&['before','above'].includes(f.rel)){const reverse=edges.get(key({subject:f.value,rel:f.rel,value:f.subject,negative:false}));return !!reverse&&!reverse.superseded;}return false;}
 function cleanRule(r){if(!r?.if||!r?.then)return null;const part=p=>({rel:norm(p.rel).slice(0,40),value:norm(p.value).slice(0,160),negative:!!p.negative});const a=part(r.if),b=part(r.then);if(!a.rel||!a.value||!b.rel||!b.value||rk(a)===rk(b))return null;return {id:JSON.stringify([a,b]),if:a,then:b,source:str(r.source,420),provenance:'user rule',verification:'reported rule',confidence:.55,at:str(r.at,40)||now()};}
 function putRule(r){rules.set(r.id,r);const k=rk(r.if);if(!ruleIndex.has(k))ruleIndex.set(k,new Set());ruleIndex.get(k).add(r.id);}
 function delRule(id){const r=rules.get(id);if(r){const a=ruleIndex.get(rk(r.if));a?.delete(id);if(!a?.size)ruleIndex.delete(rk(r.if));rules.delete(id);}}
 for(const r of (Array.isArray(raw.rules)?raw.rules:[]).slice(-maxRules)){const v=cleanRule(r);if(v)putRule(v);}
 function rule(text,remove=false){const m=String(text).match(/^(?:forget )?rule:\s*([a-z ]{1,40})\s*=\s*(.{1,160}?)\s*=>\s*([a-z ]{1,40})\s*=\s*(.{1,160})$/i);if(!m)return null;const part=(rel,value)=>({rel,value:value.replace(/^not /i,''),negative:/^not /i.test(value)}),r=cleanRule({if:part(m[1],m[2]),then:part(m[3],m[4]),source:text});if(!r)return null;if(remove){if(!rules.has(r.id))return {changed:false};delRule(r.id);notify('Removed learned rule');return {changed:true};}if(rules.has(r.id))return {changed:false};putRule(r);if(rules.size>maxRules)delRule(rules.keys().next().value);notify('Learned rule: '+r.if.rel+' → '+r.then.rel);return {changed:true};}
 function query(q,budget,config={}){
  if(!q?.subject||!['get','yesno'].includes(q.kind))return null;
  const direct=get(q.subject,q.rel),desired=q.kind==='yesno'?direct.filter(f=>f.value===q.value):direct;
  const conflict=fs=>({kind:'conflict',confidence:0,facts:fs,text:'I have conflicting reports: '+fs.slice(0,4).map(f=>'“'+f.source+'”').join(' / ')+'. Which is correct?'});
  if(desired.some(conflicting))return conflict(desired.filter(conflicting));
 if(['before','above'].includes(q.rel)&&q.kind==='yesno'){const queue=[q.value],seen=new Set();let cycle=false;while(queue.length&&seen.size<64){if(!budget.trySpend(1))return {kind:'unknown',confidence:0,text:'The order cannot be checked within the current budget.',facts:[]};const x=queue.shift();if(x===q.subject){cycle=true;break;}if(seen.has(x))continue;seen.add(x);for(const f of get(x,q.rel))if(!f.negative&&!seen.has(f.value))queue.push(f.value);}if(cycle&&get(q.subject,q.rel).some(f=>!f.negative))return {kind:'conflict',confidence:0,text:'The reported ordering may be cyclic or reversed. I need more information.',facts:[]};}
  if(q.kind==='get'&&desired.length){const unique=new Set(desired.filter(f=>!f.negative).map(f=>f.value));if((['name','age','birthday','color','location','hometown','job','pronouns'].includes(q.rel)||q.rel?.startsWith('favorite '))&&unique.size>1)return conflict(desired);return {kind:'grounded',confidence:.65,facts:desired.slice(0,4),text:'You taught me: '+desired.slice(0,4).map(f=>'“'+f.source+'”').join('; ')+'.'};}
  if(q.kind==='yesno'&&desired.length){const f=desired[0];return {kind:'grounded',confidence:.65,facts:[f],text:(f.negative===!!q.negative?'Yes. ':'No. ')+'You taught me: “'+f.source+'”.'};}
  if(config.reasoning===false)return null;
  const proofs=new Map(),queue=[],blocked=new Set();
  for(const f of get(q.subject)){if(conflicting(f)){blocked.add(JSON.stringify([f.rel,f.value]));continue;}const p={...f,dependencies:[key(f)],depth:0};proofs.set(rk(p),p);queue.push(p);}
  let truncated=false;
  while(queue.length&&proofs.size<64){if(!budget.trySpend(1)){truncated=true;break;}const p=queue.shift();if(p.depth>=4)continue;const candidates=[];
   if(['type','before','above'].includes(p.rel)&&!p.negative)for(const f of get(p.value,p.rel))if(!f.negative&&!conflicting(f))candidates.push({rel:p.rel,value:f.value,negative:false,dependencies:[...p.dependencies,key(f)],confidence:Math.min(p.confidence,f.confidence)*.9,rule:p.rel==='type'?'category':'ordered relation'});
   for(const id of ruleIndex.get(rk(p))||[]){const r=rules.get(id);candidates.push({...r.then,dependencies:[...p.dependencies,'rule:'+id],confidence:Math.min(p.confidence,r.confidence)*.9,rule:'taught rule'});}
   for(const c of candidates){if(proofs.has(rk(c))||blocked.has(JSON.stringify([c.rel,c.value]))||c.value===q.subject)continue;if(proofs.size>=64){truncated=true;break;}const v={...c,subject:q.subject,depth:p.depth+1,verification:'inferred'};proofs.set(rk(v),v);queue.push(v);}
  }
  if(queue.length&&proofs.size>=64)truncated=true;
  if(truncated)return {kind:'unknown',confidence:0,text:'I reached my reasoning budget before checking all competing paths.',facts:[]};
  const inferred=[...proofs.values()].filter(f=>f.depth>0&&(!q.rel||f.rel===q.rel)&&(q.kind!=='yesno'||f.value===q.value));
  if(inferred.some(f=>proofs.has(rk({...f,negative:!f.negative}))))return {kind:'conflict',confidence:0,text:'My learned rules imply conflicting conclusions. I need a correction.',facts:[]};
  if(!inferred.length)return null;
  const f=inferred[0],evidence=f.dependencies.map(k=>k.startsWith('rule:')?rules.get(k.slice(5))?.source:edges.get(k)?.source).filter(Boolean);
  // Validate every dependency still exists and is active. This is provenance checking, not external truth.
  if(evidence.length!==f.dependencies.length||f.dependencies.some(k=>!k.startsWith('rule:')&&(edges.get(k)?.superseded||conflicting(edges.get(k)))))return null;
  const prefix=q.kind==='yesno'?(f.negative===!!q.negative?'Based on what you taught me, yes: ':'Based on what you taught me, no: '):'I infer: ';
  return {kind:'inference',confidence:f.confidence,facts:[],proof:{...f,evidence},text:prefix+f.subject+' '+(f.negative?'not ':'')+f.rel+' '+f.value+'. Evidence: '+evidence.join('; ')+'.'};
 }
 function touch(fs){for(const f of fs||[]){const v=edges.get(key(f));if(v){v.lastAccess=now();v.relevance=Math.min(1,v.relevance+.01);}}}
 function search(q){q=norm(q);if(!q)return [];const direct=get(q),terms=q.split(' ').slice(0,8),others=direct.length?direct:[...edges.values()].filter(f=>!f.superseded&&terms.every(t=>(f.subject+' '+f.rel+' '+f.value).includes(t)));return others.slice(0,12).map(f=>({subject:f.subject,relation:f.rel,value:f.value,negative:f.negative,source:f.source,verification:f.verification}));}
 function snapshot(){return {edges:[...edges.values()].map(f=>({...f})),rules:[...rules.values()].map(r=>({...r}))};}
 function info(){return {concepts:[...subjects.keys()].filter(s=>get(s).length).length,edges:[...edges.values()].filter(f=>!f.superseded).length,rules:rules.size,relations:[...edges.values()].filter(f=>!f.superseded).slice(-8),conflicts:[...edges.values()].filter(f=>!f.superseded&&conflicting(f)).length};}
 return {sync,rule,query,touch,search,snapshot,info,notices:()=>notices.splice(0)};
}

/* PNZ cognitive coordinator: interpretation → retrieval → planning → execution → verification → learning. */
function createCognitiveRuntime(raw={},options={}){
 raw=raw&&typeof raw==='object'?raw:{};
 const catalog=pnzTools(),graph=pnzGraph(raw.graph||{}),{map,valid,eq,schemas}=catalog;
 const now=()=>new Date().toISOString(),clock=()=>typeof performance!=='undefined'?performance.now():Date.now(),norm=s=>String(s??'').toLowerCase().trim().replace(/\s+/g,' '),str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
 const int=x=>Number.isSafeInteger(x)&&x>=0?Math.min(1000000,x):0;
 const last=(a,n)=>Array.isArray(a)?a.slice(-n):[];
 catalog.reg('knowledge-search','retrieval','Search reported local relationships',schemas.S,schemas.A,['knowledge search','memory search'],q=>graph.search(q),null,3);
 const state={version:1,budget:[16,32,64].includes(raw.budget)?raw.budget:32,skills:[],routes:Object.create(null),reliability:Object.create(null),gaps:[],history:[],counts:{turns:0,solved:0,unknown:0,errors:0,learned:0},feedback:{positive:0,negative:0}};
 for(const k of Object.keys(state.counts))state.counts[k]=int(raw.counts?.[k]);
 for(const k of Object.keys(state.feedback))state.feedback[k]=int(raw.feedback?.[k]);
 for(const id of map.keys()){const r=raw.reliability?.[id];state.reliability[id]={attempts:int(r?.attempts),success:Math.min(int(r?.attempts),int(r?.success)),verified:Math.min(int(r?.success),int(r?.verified)),failures:int(r?.failures)};}
 for(const k of Object.keys(raw.routes||{}).slice(0,64)){const id=raw.routes[k];if(k.length<=80&&map.has(id))state.routes[k]=id;}
 for(const g of last(raw.gaps,64))if(g&&typeof g.query==='string')state.gaps.push({query:str(g.query,200),count:int(g.count),at:str(g.at,40)});
 for(const h of last(raw.history,64))if(h&&typeof h.kind==='string')state.history.push({kind:str(h.kind,30),cost:int(h.cost),ms:Math.max(0,Math.min(60000,Number(h.ms)||0)),at:str(h.at,40)});
 let trace=null,notices=[];
 function tick(k){state.counts[k]=Math.min(1000000,state.counts[k]+1);}
 function notice(x){notices.push(String(x).slice(0,180));if(notices.length>8)notices.shift();}
 function budget(n=state.budget){return {remaining:n,used:0,trySpend(cost){if(cost>this.remaining)return false;this.remaining-=cost;this.used+=cost;return true;},spend(cost){if(!this.trySpend(cost))throw Error('Reasoning budget exhausted');}};}
 function info(t){return {id:t.id,domain:t.domain,description:t.description,input:t.input,output:t.output,cost:t.cost,capabilities:t.capabilities,verification:t.reference?'cross-check':t.verify?'invariant':'schema only',reliability:{...state.reliability[t.id]}};}
 function discover(q,max=8){return catalog.search(q,Math.min(max,16)).map(info);}
 function execute(id,input,b,events,config={},dry=false){
  const t=map.get(id);if(!t)throw Error('Unknown local tool: '+id);b.spend(t.cost);
  const r=state.reliability[id],start=clock();if(!dry)r.attempts=Math.min(1000000,r.attempts+1);
  try{if(!valid(input,t.input))throw Error('Invalid input for '+id);const value=t.run(input);if(!valid(value,t.output))throw Error('Invalid or oversized output from '+id);
   const checked=config.verification!==false&&(t.reference?eq(value,t.reference(input)):t.verify?!!t.verify(input,value):false);
   if(config.verification!==false&&(t.reference||t.verify)&&!checked)throw Error('Cross-check failed for '+id);
   if(!dry){r.success=Math.min(r.attempts,r.success+1);if(checked)r.verified=Math.min(r.success,r.verified+1);}
   events.push({tool:id,status:checked?'checked':'computed',cost:t.cost,ms:clock()-start});return {value,checked};
  }catch(e){if(!dry)r.failures=Math.min(1000000,r.failures+1);events.push({tool:id,status:'failed',cost:t.cost,ms:clock()-start});throw e;}
 }
 const skillID=ids=>ids.join('>'),chainOK=ids=>Array.isArray(ids)&&ids.length>=2&&ids.length<=8&&ids.every(id=>map.has(id)&&map.get(id).reference);
 function runChain(ids,input,b,events,config={},dry=false){let value=input,checked=true;for(const id of ids){const r=execute(id,value,b,events,config,dry);value=r.value;checked=checked&&r.checked;}return {value,checked};}
 // Generated signed/fractional, repeated, and boundary examples are excluded if identical to the training input.
 function validateChain(ids,input,exclude=[]){
  if(!chainOK(ids))return null;
  const first=map.get(ids[0]),fixtures=first.input.type==='array'?[[2,3,5],[-4,2,7],[0,0,9],[1.25,3.5,4.75],[5],[8,8,-2,1],[-6,-3,0,4]]:first.input.type==='number'?[-8,-1,0,2,3.25,12,100]:[];
  let passed=0,total=0;
  for(const x of fixtures){if(eq(x,input)||exclude.some(v=>eq(v,x)))continue;total++;try{let expected=x;for(const id of ids){const t=map.get(id);if(!valid(expected,t.input))throw Error('type mismatch');expected=t.reference(expected);if(!valid(expected,t.output))throw Error('reference invalid');}const actual=runChain(ids,x,budget(64),[],{},true);if(actual.checked&&eq(actual.value,expected))passed++;}catch{}}
  return {passed,total};
 }
 for(const s of last(raw.skills,32)){if(!s||!chainOK(s.tools))continue;const t=validateChain(s.tools,null);if(t?.total>=5&&t.passed===t.total&&!state.skills.some(x=>x.id===skillID(s.tools)))state.skills.push({id:skillID(s.tools),tools:[...s.tools],name:s.tools.join(' → '),tests:t,uses:int(s.uses),at:str(s.at,40)||now()});}
 function acquire(ids,input,b,config,exclude=[]){
  if(config.learning===false||config.verification===false||!chainOK(ids))return null;
  const id=skillID(ids),old=state.skills.find(s=>s.id===id);if(old){old.uses=Math.min(1000000,old.uses+1);return old;}
  // Cross-validation is charged separately, bounded to seven fixtures and eight operations.
  const cost=7*ids.reduce((n,id)=>n+map.get(id).cost,0);if(!b.trySpend(cost))return null;
  const tests=validateChain(ids,input,exclude);if(!tests||tests.total<5||tests.passed!==tests.total)return null;
  const s={id,tools:[...ids],name:ids.join(' → '),tests,uses:1,at:now()};state.skills.push(s);if(state.skills.length>32)state.skills.shift();notice('Acquired procedure: '+s.name+' ('+tests.passed+'/'+tests.total+' variations)');tick('learned');return s;
 }
 function recordGap(q){q=str(norm(q),200);if(!q)return;const g=state.gaps.find(g=>g.query===q);if(g){g.count=Math.min(1000000,g.count+1);g.at=now();}else{state.gaps.push({query:q,count:1,at:now()});if(state.gaps.length>64)state.gaps.shift();}}
 function resolveGap(q){q=norm(q).slice(0,200);state.gaps=state.gaps.filter(g=>g.query!==q);}
 function gaps(){return state.gaps.slice(-8).map(g=>({...g}));}
 function checkQuery(q){return graph.query(q,budget(state.budget),{});}
 function recordLearning(text){notice(text);tick('learned');}
 function parseNums(s){const t=s.trim().replace(/^\[|\]$/g,'');if(!t||!/^[\d.eE+\-,\s]+$/.test(t))return null;const a=t.split(/[\s,]+/).filter(Boolean).map(Number);return a.length&&a.length<=128&&a.every(x=>valid(x,schemas.N))?a:null;}
 function parseInput(s){s=s.trim();try{const x=JSON.parse(s);if(valid(x,schemas.A))return x;}catch{}const a=parseNums(s);return a?(a.length===1?a[0]:a):s;}
 function perceive(text){
  const original=String(text).trim().slice(0,1500),s=norm(original).replace(/[?]$/,''),p=(id,input)=>({kind:'pipeline',ids:[id],input});let m;
  if(/^learn procedure:/i.test(original)){try{return {kind:'synthesize',data:JSON.parse(original.slice(original.indexOf(':')+1))};}catch{return {kind:'invalid',text:'Provide JSON with tools and examples arrays.'};}}
  if(/^(?:forget )?rule:/i.test(original))return {kind:'rule',text:original};
  if((m=original.match(/^tool:\s*([a-z0-9-]+)\s+([\s\S]+)$/i)))return p(norm(m[1]),parseInput(m[2]));
  if((m=original.match(/^(pipeline|skill):\s*([a-z0-9-]+(?:\s*(?:\||>)\s*[a-z0-9-]+){1,7})\s*:\s*([\s\S]+)$/i)))return {kind:'pipeline',ids:m[2].split(/[|>]/).map(norm),input:parseInput(m[3]),reuse:m[1].toLowerCase()==='skill'};
  if(/^(?:tool|pipeline|skill):/i.test(original))return {kind:'invalid',text:'Use tool: name JSON or pipeline: first | second: JSON.'};
  if((m=original.match(/^tools(?:\s*:\s*(.+))?$/i)))return {kind:'discover',query:m[1]||''};
  if(/^(?:what can you do|what tools do you have|what are your skills)$/.test(s))return {kind:'discover',query:''};
  if((m=s.match(/^(?:what is |calculate |compute )?(-?[\d(][\d.e+\-*/%^()\s]*[\d)])$/i))&&/[+*/%^()-]/.test(m[1]))return p('calculate',m[1]);
  if((m=s.match(/^(?:what is |calculate )?(-?\d+(?:\.\d+)?)\s*(?:%|percent) of (-?\d+(?:\.\d+)?)$/)))return p('percent',{percent:Number(m[1]),value:Number(m[2])});
  if((m=s.match(/^(?:square|double) the (sum|mean|average|median|product) of (.+)$/))){const a=parseNums(m[2]);if(a)return {kind:'pipeline',ids:[m[1]==='average'?'mean':m[1],s.startsWith('square')?'square':'double'],input:a};}
  if((m=s.match(/^(?:what is |find |calculate )?(sum|total|mean|average|median|minimum|min|maximum|max|range|variance|standard deviation|stdev|product|sort|unique|count)(?: of)?\s+(.+)$/))){const a=parseNums(m[2]);if(a)return {kind:'route',query:m[1],input:a};}
  if((m=s.match(/^(?:what is |find )?(square|double|absolute value|sqrt|square root|round|factorial|fibonacci)(?: of)?\s+(-?\d+(?:\.\d+)?)$/)))return {kind:'route',query:m[1],input:Number(m[2])};
  if((m=s.match(/^is (\d+) (?:a )?prime(?: number)?$/)))return p('prime',Number(m[1]));
  if((m=s.match(/^(?:what is |find )?(gcd|lcm)(?: of)?\s+(-?\d+)[, ]+(?:and )?(-?\d+)$/)))return p(m[1],{a:Number(m[2]),b:Number(m[3])});
  if((m=s.match(/^(?:what is |convert )?(-?\d+(?:\.\d+)?)\s*(?:°|degrees? )?(celsius|fahrenheit) (?:to|in) (celsius|fahrenheit)$/))&&m[2]!==m[3])return p(m[3],Number(m[1]));
  if((m=s.match(/^(?:what is |how many )?days between (\d{4}-\d{2}-\d{2}) (?:and|to) (\d{4}-\d{2}-\d{2})$/)))return p('days-between',{a:m[1],b:m[2]});
  if((m=s.match(/^(?:what (?:day|weekday) is|weekday of) (\d{4}-\d{2}-\d{2})$/)))return p('weekday',m[1]);
  // Recursive composition of supported unary/list operators, e.g. double the square of the sum of 1,2,3.
  function nested(q,depth=0){if(depth>6)return null;const n=q.match(/^(?:the )?(square|double|absolute value|round|sum|total|mean|average|median|minimum|min|maximum|max|sort|unique|count|product)(?: of| the)?\s+(.+)$/);if(!n)return null;const alias=n[1],tool=catalog.search(alias,12).find(t=>t.id===alias||t.aliases.includes(alias));if(!tool)return null;const child=nested(n[2],depth+1);if(child)return {ids:[...child.ids,tool.id],input:child.input};const a=parseNums(n[2]);if(!a)return null;const value=tool.input.type==='number'&&a.length===1?a[0]:a;if(!valid(value,tool.input))return null;return {ids:[tool.id],input:value};}
  const composed=nested(s.replace(/^(?:what is |calculate |find )/,''));if(composed&&composed.ids.length>1)return {kind:'pipeline',...composed};
  return {kind:'dialogue',text:original};
 }
 function route(intent,config,b,events){
  const k=norm(intent.query).slice(0,80),cached=config.routing!==false&&state.routes[k],ids=[];
  // A previously successful route bypasses candidate enumeration, unless execution fails.
  if(cached&&map.has(cached)&&valid(intent.input,map.get(cached).input)){b.spend(1);events.push({stage:'Retrieve',status:'learned route',candidates:1});return {key:k,ids:[cached],cached:true};}
  const found=catalog.search(k,12);b.spend(1+Math.max(1,Math.ceil(found.length/3)));for(const t of found)if(valid(intent.input,t.input)&&(t.id===k||t.aliases.includes(k)))ids.push(t.id);
  ids.sort((a,b)=>{const x=state.reliability[a],y=state.reliability[b];return (y.success+1)/(y.attempts+2)-(x.success+1)/(x.attempts+2)||a.localeCompare(b);});
  events.push({stage:'Retrieve',candidates:found.length});return {key:k,ids,cached:false};
 }
 function finish(result,events,b,start,config){
  events.push({stage:'Respond',status:result.kind});
  trace={stages:events.slice(-24),cost:b.used,remaining:b.remaining,ms:Math.max(0,clock()-start),status:result.kind,confidence:result.confidence??null,proof:result.proof||null,routeCached:!!result.routeCached};
  if(config.measure!==false){tick('turns');tick(result.kind==='unknown'||result.kind==='conflict'?'unknown':result.kind==='error'?'errors':'solved');state.history.push({kind:result.kind,cost:b.used,ms:trace.ms,at:now()});if(state.history.length>64)state.history.shift();}
  return result;
 }

 function synthesize(data,b,events,config){
  if(config.learning===false||config.verification===false)return {kind:'unknown',text:'Procedure acquisition requires learning and verification.'};
  if(!data||!Array.isArray(data.tools)||data.tools.length<2||data.tools.length>8||!Array.isArray(data.examples)||data.examples.length<3||data.examples.length>8||!data.examples.every(x=>x&&valid(x.input,schemas.A)&&valid(x.output,schemas.A))||new Set(data.examples.map(x=>JSON.stringify(x.input))).size!==data.examples.length)throw Error('Provide 2–8 candidate tool names and 3–8 distinct input/output examples');
  const ids=[...new Set(data.tools)].filter(id=>typeof id==='string'&&map.get(id)?.reference);if(ids.length<2)throw Error('At least two cross-checked candidate tools required');
  events.push({stage:'Hypothesize',status:'typed two-stage program search'});const matches=[];let truncated=false;
  outer:for(const a of ids){if(!data.examples.every(x=>valid(x.input,map.get(a).input)))continue;
   for(const c of ids){const chain=[a,c];let ok=true;for(const ex of data.examples){
     if(b.remaining<map.get(a).cost+map.get(c).cost){truncated=true;break outer;}
     try{const result=runChain(chain,ex.input,b,[],config,true);if(!result.checked||!eq(result.value,ex.output)){ok=false;break;}}catch{ok=false;break;}
    }if(ok)matches.push(chain);
   }
  }
  events.push({stage:'Verify',status:matches.length+' candidate procedures matched all examples'+(truncated?' (search incomplete)':'')});
  if(truncated)return {kind:'unknown',text:'The search budget expired before I could exclude competing procedures. Use a larger reasoning budget or fewer candidate tools.'};
  if(matches.length!==1)return {kind:'unknown',text:matches.length?'Several procedures fit your examples: '+matches.map(x=>x.join(' → ')).slice(0,5).join('; ')+'. Provide more discriminating examples.':'No two-stage procedure using those tools fit every example.'};
  const chosen=matches[0],sk=acquire(chosen,null,b,config,data.examples.map(x=>x.input));
  return sk?{kind:'teaching',confidence:.95,text:'I discovered '+sk.name+' from your examples. It matched every supplied example and passed '+sk.tests.passed+'/'+sk.tests.total+' separate implementation-check variations. Use skill: '+sk.id+': [new input].'}:{kind:'unknown',text:'A candidate matched: '+chosen.join(' → ')+', but I have not completed its independent variation checks. Increase the budget or provide different examples.'};
 }

 function process(text,query=null,config={}){
  if(config.enabled===false)return null;
  const b=budget([16,32,64].includes(config.budget)?config.budget:state.budget),start=clock(),events=[{stage:'Interpret'}],intent=perceive(text),end=r=>finish(r,events,b,start,config);
  try{
   if(intent.kind==='invalid')return end({kind:'error',confidence:0,text:intent.text});
   if(intent.kind==='synthesize'){if(config.tools===false)return end({kind:'unknown',text:'Local tools are disabled.'});return end(synthesize(intent.data,b,events,config));}
   if(intent.kind==='rule'){if(config.learning===false)return end({kind:'unknown',text:'Learning is disabled.'});const r=graph.rule(intent.text,/^forget /i.test(intent.text));if(!r)throw Error('Use rule: relation=value => relation=value');if(r.changed)tick('learned');events.push({stage:'Learn',status:r.changed?'rule updated':'unchanged'});return end({kind:'teaching',confidence:.55,text:r.changed?'I updated my user-taught rules. They are not independently verified.':'No rule changed.'});}
   if(intent.kind==='discover'){const results=intent.query?discover(intent.query):[...map.values()].slice(0,12).map(info);return end({kind:'grounded',text:results.length?'I have '+map.size+' local tools. '+results.map(t=>t.id+' — '+t.description).join('; ')+'. Use tool: name JSON, or pipeline: name | name: JSON.':'No matching local tool.'});}
   if(intent.kind==='dialogue'){
    if(query&&config.graph!==false){events.push({stage:'Retrieve'},{stage:'Hypothesize'});const r=graph.query(query,b,config);if(r){events.push({stage:'Verify',status:r.kind==='inference'?'active provenance checked':r.kind});if(r.kind==='grounded')graph.touch(r.facts);if(r.kind==='grounded'||r.kind==='inference')resolveGap(text);return end(r);}}
    return null;
   }
   if(config.tools===false)return end({kind:'unknown',text:'Local tool execution is disabled.'});
   let plans=[],r=null;
   if(intent.kind==='route'){r=route(intent,config,b,events);plans=r.ids.map(id=>[id]);}
   else{if(intent.reuse&&!state.skills.some(s=>s.id===skillID(intent.ids)))return end({kind:'unknown',text:'That procedure has not been acquired. Run it as a pipeline first.'});plans=[intent.ids];}
   if(!plans.length){recordGap(text);return end({kind:'unknown',text:'I could not find a suitable local tool.'});}
   events.push({stage:'Plan'});let err='';
   for(let i=0;i<plans.length&&i<3;i++){const ids=plans[i];try{
    const result=runChain(ids,intent.input,b,events,config);events.push({stage:'Verify',status:result.checked?'cross-check passed':'schema checked; not independently verified'});
    if(r&&config.learning!==false&&config.routing!==false&&result.checked&&state.routes[r.key]!==ids[0]){if(Object.keys(state.routes).length>=64)delete state.routes[Object.keys(state.routes)[0]];state.routes[r.key]=ids[0];notice('Learned route: '+r.key+' → '+ids[0]);tick('learned');}
    const sk=ids.length>1?acquire(ids,intent.input,b,config):null;resolveGap(text);
    events.push({stage:'Learn',status:sk?'tested procedure':'no new procedure'});
    const value=typeof result.value==='string'?result.value:JSON.stringify(result.value);
    return end({kind:'tool',value:result.value,verified:result.checked,confidence:result.checked?.95:.7,routeCached:!!r?.cached,text:value.slice(0,1000)+' ('+ids.join(' → ')+(result.checked?'; checked':'; computed')+').'+(sk?' Procedure '+sk.name+' passed '+sk.tests.passed+'/'+sk.tests.total+' variations.':'')});
   }catch(e){err=String(e.message||e);events.push({stage:'Refine',status:err.slice(0,120)});if(r?.cached&&i===0){delete state.routes[r.key];const alt=route(intent,{...config,routing:false},b,events);for(const id of alt.ids)if(id!==ids[0])plans.push([id]);}if(!b.remaining)break;}}
   recordGap(text);return end({kind:'error',confidence:0,text:'I could not complete that: '+err+'.'});
  }catch(e){return end({kind:'error',confidence:0,text:'I could not complete that: '+String(e.message||e)+'.'});}
 }
 function snapshot(){return JSON.parse(JSON.stringify({...state,graph:graph.snapshot()}));}
 function skills(){return state.skills.map(s=>({id:s.id,name:s.name,tests:{...s.tests},uses:s.uses}));}
 function inspector(){const g=graph.info();return {...g,tools:map.size,domains:[...new Set([...map.values()].map(t=>t.domain))],skills:skills(),gaps:state.gaps.slice(-8),budget:state.budget,trace,counts:{...state.counts},feedback:{...state.feedback},bytes:JSON.stringify(snapshot()).length,reliability:[...map.values()].filter(t=>state.reliability[t.id].attempts).map(info).slice(-12)};}
 function summary(){return {tools:map.size,procedures:state.skills.length,counts:{...state.counts},gaps:state.gaps.length,budget:state.budget,lastMs:trace?.ms??0,lastCost:trace?.cost??0};}
 function setBudget(v){if([16,32,64].includes(v))state.budget=v;return state.budget;}
 function feedback(v){const k=v>0?'positive':'negative';state.feedback[k]=Math.min(1000000,state.feedback[k]+1);}
 return {process,perceive,discover,syncFacts:graph.sync,snapshot,skills,inspector,summary,setBudget,feedback,recordGap,resolveGap,gaps,checkQuery,recordLearning,notices:()=>[...graph.notices(),...notices.splice(0)].slice(-8),registry:()=>[...map.values()].map(info)};
}