let mapOpen=false,operation=null,records={},net=null,cell=0,detail=null,hit=[]
const surface=$('cortex')
function resetMap(n){
 mapOpen=false;operation=null;records={};$('welcome').hidden=!!n
 $('mapButton').setAttribute('aria-pressed','false')
 $('intro').hidden=false;$('mapInfo').hidden=true
 $('researchAllowed').checked=false;$('autoLookup').checked=false;$('autoLookup').disabled=true;cell=0;net=null;detail=null;post('circuit')
 if(!n)requestAnimationFrame(paint)
}
function receiveMap(m){
 if(m.memory)records=m.memory
 if(m.kind)operation=m
 if($('memoryDialog').open){if(m.memory)listMemory();else post('memory_view')}
 if(mapOpen)describeCell()
}
function listMemory(){
 const host=$('records'),query=$('filterMemory').value.toLowerCase()
 host.replaceChildren()
 for(const [key,label] of [['trace','Last evidence'],['claims','Reported relationships'],['notes','Wikipedia sources'],['units','Measurements']]){
  const rows=(records[key]||[]).filter(s=>s?.toLowerCase().includes(query))
  if(!rows.length)continue
  const h=document.createElement('h3');h.textContent=label;host.append(h)
  for(const text of rows){const el=document.createElement('div');el.textContent=text;host.append(el)}
 }
 if(!host.childElementCount)host.textContent='No matching memories.'
}
$('filterMemory').oninput=listMemory
$('libraryButton').onclick=()=>{openSheet('memoryDialog');post('memory_view')}
$('mapButton').onclick=()=>{
 mapOpen=!mapOpen;$('mapButton').setAttribute('aria-pressed',mapOpen)
 $('welcome').hidden=!mapOpen&&!!sourceThread.querySelector('.message')
 $('intro').hidden=mapOpen;$('mapInfo').hidden=!mapOpen
 if(!$('welcome').hidden){paint();post('circuit')}
}
$('more').onclick=()=>{
 const open=$('extras').hidden;$('extras').hidden=!open;$('more').setAttribute('aria-expanded',open)
}
for(const b of document.querySelectorAll('[data-draft]'))b.onclick=()=>{
 if(b.dataset.draft.startsWith('Look')&&!$('researchAllowed').checked)$('openSettings').click()
 $('text').value=b.dataset.draft;$('text').focus()
}
document.addEventListener('click',e=>{
 if(!$('extras').hidden&&!e.target.closest('#extras,#more')){$('extras').hidden=true;$('more').setAttribute('aria-expanded','false')}
})
// Two directed hops. Each node is a WASM cell, and every line comes from a synapse slot.
function updateCircuit(m){
 net=m
 if(!net.a.length){$('cellRole').textContent='Neural engine unavailable';return}
 if(cell>=net.a.length){detail=null;cell=0}
 if($('cellId').options.length!==net.a.length){
  $('cellId').replaceChildren()
  for(let i=0;i<net.a.length;i++)$('cellId').add(new Option('#'+i,i))
 }
 $('cellId').value=String(cell)
 if(!detail||detail.id!==cell||detail.vocabSize!==latest?.vocab||detail.total!==net.a.length)post('cell_detail',{id:cell})
 paint()
}
function showCell(m){
 if(m.id!==cell)return
 detail={...m,vocabSize:latest?.vocab,total:net?.a.length};describeCell()
}
function selectCell(id){
 if(!net?.a.length)return
 cell=(id+net.a.length)%net.a.length
 $('cellId').value=String(cell)
 detail=null;post('cell_detail',{id:cell});paint()
}
function linksFrom(id){
 const out=[],k=net.targets.length/net.a.length
 for(let j=0;j<k;j++){
  const slot=id*k+j
  out.push({id:net.targets[slot],weight:net.weights[slot]})
 }
 return out
}
function describeCell(){
 if(!net||!detail||detail.id!==cell)return
 const links=linksFrom(cell).sort((a,b)=>b.weight-a.weight)
 const incoming=net.targets.reduce((n,x)=>n+(x===cell),0)
 const live=latest?.cognition?.neuralEnabled&&latest.mode!=='paused'
 setText($('cellRole'),detail.role+' · '+(live?'Running':'Paused'))
 setText($('purpose'),detail.purpose)
 setText($('wiring'),incoming+' incoming · '+links.length+' outgoing · strongest to #'+links[0].id+' ('+links[0].weight.toFixed(2)+')')
 const words=detail.words.length?'Input examples from the neural vocabulary: '+detail.words.join(', ')+'. ':detail.sensory?'No matching neural vocabulary yet. ':''
 setText($('connections'),words+'This cell feeds signal '+detail.channel+' in the word predictor, shared by '+detail.shared+' cells including this one. No individual word meaning has been established. The chat decoder runs separately.\n\nOutgoing weights\n'+links.map(l=>'#'+l.id+'  '+(detail.inhibitory?'−':'+')+l.weight.toFixed(3)).join('   ·   '))
 setText($('eventName'),operation?.kind||'No chat operation yet')
 setText($('evidence'),operation?.labels.join('\n')||'')
}
function paint(){
 if($('welcome').hidden||!surface.clientWidth||!net?.a.length)return
 const d=Math.min(2,devicePixelRatio||1),w=surface.clientWidth,h=surface.clientHeight
 surface.width=w*d;surface.height=h*d
 const g=surface.getContext('2d')
 g.scale(d,d)
 const x=w/2,y=h/2,rx=w*.44,ry=h*.46,small=w<430
 const root={id:cell,x,y},first=[],second=[],known=new Map([[cell,root]]),paths=[]
 const point=(id,t,r)=>({id,x:x+rx*r*Math.cos(t),y:y+ry*r*Math.sin(t)})
 const direct=linksFrom(cell)
 for(const [i,link] of direct.entries()){
  const p=known.get(link.id)||point(link.id,i*2*Math.PI/direct.length-Math.PI/2,.56)
  if(!known.has(p.id)){known.set(p.id,p);first.push(p)}
  paths.push([root,p,link.weight,true])
 }
 for(const p of first)for(const link of linksFrom(p.id)){
  if(!known.has(link.id)){
   const q={id:link.id};known.set(q.id,q);second.push(q)
  }
  paths.push([p,known.get(link.id),link.weight,false])
 }
 second.forEach((p,i)=>Object.assign(p,point(p.id,i*Math.PI*2/second.length-Math.PI/2-.21,1)))
 function color(id){return net.types[id]?'#ffac8d':id<96?'#b9adff':'#78d8dc'}
 for(const [a,b,weight,main] of paths.reverse()){
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1
  g.strokeStyle=g.fillStyle=color(a.id)
  g.globalAlpha=main?.48+Math.min(.45,weight*.1):.13+Math.min(.28,weight*.065)
  g.lineWidth=main?1+Math.min(2.3,weight*.52):.5+Math.min(1,weight*.21)
  g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()
  if(main){
   g.save();g.translate(b.x-dx/len*(small?18:23),b.y-dy/len*(small?18:23))
   g.rotate(Math.atan2(dy,dx));g.beginPath();g.moveTo(3,0);g.lineTo(-4,-3.4);g.lineTo(-4,3.4);g.closePath();g.fill();g.restore()
  }
 }
 g.globalAlpha=1;g.textAlign='center';g.textBaseline='middle';hit=[]
 for(const p of [...second,...first,root]){
  const focus=p===root,near=focus||first.includes(p),r=focus?(small?23:28):near?(small?11:14):(small?2.6:3.7)
  const ink=color(p.id),active=Math.min(1,Math.max(0,net.a[p.id]))
  function disk(radius,fill){g.beginPath();g.arc(p.x,p.y,radius,0,Math.PI*2);g.fillStyle=fill;g.fill()}
  if(active>.01||focus)disk(r+5+active*7,ink+'30')
  disk(r,ink)
  if(near){
   if(!focus)disk(r-1.3,'#171620')
   g.fillStyle=focus?'#141222':ink
   g.font=(focus?'600 14px':small?'9px':'11px')+' system-ui'
   g.fillText((focus?'#':'')+p.id,p.x,p.y)
  }
  hit.push({...p,r})
 }
 describeCell()
}
$('prevCell').onclick=()=>selectCell(cell-1)
$('nextCell').onclick=()=>selectCell(cell+1)
$('cellId').onchange=()=>selectCell(Number($('cellId').value))
surface.onclick=e=>{
 const box=surface.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
 const best=hit.map(p=>({...p,d:Math.hypot(x-p.x,y-p.y)})).filter(p=>p.d<=Math.max(10,p.r+2)).sort((a,b)=>a.d-b.d)[0]
 if(!mapOpen)$('mapButton').click()
 if(best)selectCell(best.id)
}
surface.onkeydown=e=>{
 if(e.key==='Enter'&&!mapOpen)$('mapButton').click()
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selectCell(cell+(e.key==='ArrowLeft'?-1:1))}
}
new ResizeObserver(paint).observe(surface)
if(chatLens)chatLens.hidden=true
