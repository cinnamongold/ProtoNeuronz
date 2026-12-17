import { readFileSync } from 'node:fs';
async function testModal(html){
 class El{
  constructor(id=''){this.id=id;this.children=[];this.style={setProperty:(k,v)=>this.style[k]=v};this.value='';this.textContent='';this.hidden=false;this.open=false;this.options=[];this.offsetHeight=70;this.clientHeight=600;this.scrollHeight=600;this.scrollTop=0;this.width=0;this.height=0;this.listeners={};this.disabled=false;this.checked=false;this.replacements=0;const classes=new Set();this.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)};}
  append(...a){this.children.push(...a);this.scrollHeight=600+this.children.length*40;}
  replaceChildren(...a){this.replacements++;this.children=[...a];this.scrollHeight=600+this.children.length*40;}
  querySelector(q){if(q==='.empty')return null;if(q==='.lens')return this.lens??(this.lens=new El());if(q==='.lens-copy')return this.copy??(this.copy=new El());if(q==='[data-close]')return this.closeButton??(this.closeButton=new El());return null;}
  hasChildNodes(){return this.children.length>0;}setAttribute(k,v){this[k]=v;}
  cloneNode(){let e=new El();e.textContent=this.textContent;e.children=this.children.map(x=>x.cloneNode?.()??x);return e;}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  getBoundingClientRect(){return {width:370,height:280,left:0,top:0,right:370,bottom:280};}
  showModal(){this.open=true;}close(){this.open=false;for(const fn of this.listeners.close||[])fn();}scrollIntoView(){}add(o){this.options.push(o);}click(){this.clicked=true;}
  getContext(){return new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:(()=>{})});}
 }
 const ids=[...html.slice(0,html.indexOf('<script>')).matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),els=new Map(ids.map(id=>[id,new El(id)])),dialogs=['brainDialog','labDialog','skillsDialog'].map(id=>els.get(id)),root=new El(),frames=new Map(),posts=[];let frame=0;
 els.get('cap').options=[{value:'256'},{value:'512'},{value:'768'}];els.get('openDiscoveries').hidden=true;els.get('updateNotice').hidden=true;
 const document={getElementById:id=>els.get(id),querySelectorAll:q=>q==='dialog'?dialogs:[],querySelector:()=>els.get('app'),createElement:()=>new El(),createTextNode:t=>({textContent:t,cloneNode(){return this;}}),documentElement:root,addEventListener(){},hidden:false};
 const window={innerHeight:800,visualViewport:{height:800,offsetTop:0,addEventListener(){}},addEventListener(){}};
 class Observer{constructor(fn){this.fn=fn;}observe(){}}
 class Worker{postMessage(m){posts.push(m);if(m.type==='refresh_save'){saveRequests++;this.onmessage({data:{type:'refresh_saved',id:m.id,ok:true}});}}}
 let serverRelease='0.8.11',servedBuild='0.8.11',failFetch=false,navigation='',saveRequests=0;
 const location={href:'https://example.org/ProtoNeuronz/',replace:u=>{navigation=u;}};
 const URL=class {constructor(path,base){this.href=path==='./version.json'?base+'version.json':path;this.searchParams={set:(k,v)=>{this.href+=(this.href.includes('?')?'&':'?')+k+'='+v;}}}static createObjectURL(){return 'blob:test';}static revokeObjectURL(){}};
 const fetch=async(u,o)=>{if(o.cache!=='no-store')throw Error('cache policy');if(failFetch)throw Error('offline');return {ok:true,json:async()=>({version:serverRelease}),text:async()=>'<meta name="pn-release" content="'+servedBuild+'">'};};
 const raf=fn=>{frames.set(++frame,fn);return frame;},cancel=id=>frames.delete(id);
 const params=['document','window','ResizeObserver','MutationObserver','requestAnimationFrame','cancelAnimationFrame','matchMedia','Worker','URL','Blob','atob','devicePixelRatio','Option','performance','navigator','confirm','location','fetch','setInterval','clearInterval','setTimeout','clearTimeout'];
 const js=html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'));
 const run=new Function(...params,js+"\nreturn {receive:m=>worker.onmessage({data:m}),layoutViewport,updateLenses,scheduleLens,openSheet,renderMsg,draw,checkUpdate,isNewerRelease,hardRefresh,readRelease};");
 const api=run(document,window,Observer,Observer,raf,cancel,()=>({matches:false,addEventListener(){}}),Worker,URL,class {},()=>'',2,class {constructor(t,v){this.value=v;}},{now:()=>1000},{hardwareConcurrency:4},()=>true,location,fetch,()=>1,()=>{},()=>1,()=>{});
 let checks=0;const ok=(x,n)=>{if(!x)throw Error(n);checks++;};
 const stats=Object.fromEntries(['neurons','synapses','vocab','ticks','spikes','births','pruned','replays','logEntries','experiences','droppedLogs','dopamine','loss','stepMs','wasmBytes'].map(k=>[k,0]));Object.assign(stats,{neurons:160,synapses:1920,mode:'awake',cap:256,storage:'indexedDB',cognition:{facts:3,questions:1,dreams:1,contradictions:0,traits:{curiosity:.5,exploration:.4,confidence:.6},regions:['language','memory','attention','prediction'].map(name=>({name,activity:.2,neurons:40,gain:1}))}});
 const lens=els.get('bottomBar').querySelector('.lens').querySelector('.lens-copy'),app=els.get('app');
 api.receive({type:'ready',chat:[],stats});ok(!els.get('send').disabled,'startup');
 api.receive({type:'chat',message:{role:'user',text:'hello'}});api.updateLenses();ok(lens.children.length===0,'flat composer avoids duplicating chat');
 api.receive({type:'capabilities',items:[]});ok(els.get('openDiscoveries').hidden,'locked state');
 api.receive({type:'capabilities',items:[{id:'lexicon',title:'Lexicon'}]});ok(!els.get('openDiscoveries').hidden&&els.get('discoveryCount').textContent==='1','skills count');
 const list=els.get('discoveryList'),button=list.children[0];api.receive({type:'capabilities',items:[{id:'lexicon',title:'Lexicon'}]});ok(list.children[0]===button,'unchanged skills not rebuilt');
 els.get('openDiscoveries').onclick();ok(els.get('skillsDialog').open&&!els.get('labDialog').open,'standalone skills sheet');
 ok(app.classList.contains('modal-open')&&lens.children.length===0,'glass paused and copies released');
 const before=frames.size;api.scheduleLens(true);api.updateLenses();ok(frames.size===before&&lens.children.length===0,'no lens updates while modal open');
 button.onclick();ok(posts.at(-1).type==='capability'&&button['aria-pressed']==='true','skill selection');
 api.receive({type:'capability_result',id:'lexicon',rows:['hello']});ok(els.get('discoveryResult').children.length===1,'skill result');
 els.get('skillsDialog').close();ok(!app.classList.contains('modal-open'),'modal resumes chat');
 api.updateLenses();ok(lens.children.length===0,'no duplicate chat after closing sheet');
 els.get('openLab').onclick();ok(els.get('traits').children.length===3,'lab populated');
 const traits=els.get('traits'),row=traits.children[0],replacements=traits.replacements;
 stats.cognition.traits.curiosity=.6;api.receive({type:'stats',stats});ok(traits.children[0]===row&&traits.replacements===replacements,'stable lab nodes');
 ok(row.children[1].value===.6,'updated live metric');
 els.get('labDialog').close();stats.ticks=123;api.receive({type:'stats',stats});ok(els.get('ticks').textContent!=='123','hidden lab not updated');
 els.get('openBrain').onclick();ok(posts.at(-1).type==='graph_visible'&&!posts.at(-1).motion&&els.get('neurons').textContent==='160','static graph mode');
 els.get('activity').checked=true;for(const fn of els.get('activity').listeners.change)fn();ok(posts.at(-1).motion===true,'activity graph mode');
 els.get('brainDialog').close();ok(posts.at(-1).type==='graph_visible'&&!posts.at(-1).value,'graph stopped');
 api.receive({type:'ready',chat:[],stats});ok(els.get('discoveryForm').hidden&&els.get('discoveryResult').children.length===0,'restore clears stale skill details');
 api.receive({type:'capabilities',items:[]});ok(els.get('openDiscoveries').hidden,'reset clears skills');
 window.visualViewport.height=430;api.layoutViewport();ok(root.style['--app-height']==='430px','keyboard resizing');
 const markup=html.slice(0,html.indexOf('<script>'));ok((markup.match(/class="lens"/g)||[]).length===1,'only composer lens remains');
 ok(!markup.match(/<header class="chatbar[^>]*>\s*<div class="lens"/),'navbar has no duplicate content');
 ok(markup.includes('.sheet::backdrop{background:#05060a91;backdrop-filter:none'),'no live modal backdrop blur');
 await Promise.resolve();await Promise.resolve();await Promise.resolve();
 ok(els.get('updateNotice').hidden,'no update on same version');
 ok(api.isNewerRelease('0.3.10','0.3.2')&&!api.isNewerRelease('0.2.9','0.3.2')&&!api.isNewerRelease('junk'),'numeric release comparison');
 ok(api.readRelease('<meta name="pn-release" content="0.3.10">')==='0.3.10','published HTML release');
 api.receive({type:'learning_notice',text:'New word: sky · 12 weights adapted'});ok(els.get('tickerText').textContent.includes('12 weights adapted'),'ticker text');
 els.get('learningTicker').onclick();ok(els.get('learningStrip').classList.contains('expanded'),'ticker expands');els.get('learningTicker').onclick();ok(!els.get('learningStrip').classList.contains('expanded'),'ticker collapses');
 els.get('learningSession').onclick();ok(posts.at(-1).type==='lesson_start'&&els.get('learningSession').disabled,'start request');
 api.receive({type:'teaching_state',state:{active:true,step:1,total:4,topic:'Vocabulary'}});ok(els.get('learningSession').textContent==='End lesson 1/4','active session');
 serverRelease='0.8.110';await api.checkUpdate(true);ok(els.get('updateNotice').hidden,'update deferred during lesson');
 els.get('learningSession').onclick();ok(posts.at(-1).type==='lesson_stop','end request');
 api.receive({type:'teaching_state',state:{active:false,step:0,total:4}});ok(!els.get('updateNotice').hidden&&els.get('updateText').textContent==='v0.8.110 available','update offered after lesson');
 els.get('laterUpdate').onclick();ok(els.get('updateNotice').hidden,'dismiss update');
 serverRelease='0.8.111';await api.checkUpdate(true);ok(!els.get('updateNotice').hidden,'newer release offered');
 servedBuild='0.8.11';await api.hardRefresh('0.8.111');ok(!navigation&&saveRequests===0,'stale deploy prevents update');
 servedBuild='0.8.111';failFetch=true;await api.hardRefresh('0.8.111');ok(!navigation&&saveRequests===0,'offline prevents update');
 failFetch=false;await api.hardRefresh('0.8.111');ok(navigation.includes('_refresh=')&&saveRequests===1,'save before refresh: '+els.get('error').textContent);
 return {checks};
}
console.log(await testModal(readFileSync(new URL('../index.html',import.meta.url),'utf8')));
