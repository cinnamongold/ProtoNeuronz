let mapOpen=false,operation=null,records={},net=null,cell=0,detail=null,hit=[]
const surface=$('cortex')
let zoom=1, panX=0, panY=0, drag=null
function resetMap(n){
 mapOpen=false;operation=null;records={};zoom=1;panX=panY=0;$('welcome').hidden=!!n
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
 for(const [key,label] of [['trace','Last evidence'],['routines','Learned routines'],['logic','Learned logic'],['claims','Reported relationships'],['notes','Wikipedia sources'],['units','Measurements']]){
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
// Every dot maps to one cell in the worker snapshot.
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
 const incoming=[]
 for(let slot=0;slot<net.targets.length;slot++){
  if(net.targets[slot]===cell)incoming.push({id:Math.floor(slot/links.length),weight:net.weights[slot]})
 }
 const excitatory=incoming.filter(link=>!net.types[link.id]).sort((a,b)=>b.weight-a.weight)
 const inhibitory=incoming.filter(link=>net.types[link.id]).sort((a,b)=>b.weight-a.weight)
 const live=latest?.cognition?.neuralEnabled&&latest.mode!=='paused'
 const type=detail.inhibitory?'reduces':'raises'
 const sourceRole=detail.sensory?'Part of the shared token input pattern.':cell>=160?'Added as the circuit grew.':'Part of the original recurrent network.'
 const influence=(link,action)=>link?'Neuron #'+link.id+' supplies its strongest '+action+' signal ('+link.weight.toFixed(3)+').':''
 setText($('cellRole'),'#'+cell+' · '+detail.role+' · '+(live?'Running':'Paused'))
 setText($('purpose'),[sourceRole,'When it fires, it '+type+' input current in '+new Set(links.map(link=>link.id)).size+' target cells. Its strongest output goes to #'+links[0].id+' at weight '+links[0].weight.toFixed(3)+'.',influence(excitatory[0],'excitatory'),influence(inhibitory[0],'inhibitory')].filter(Boolean).join(' '))
 setText($('wiring'),excitatory.length+' excitatory inputs · '+inhibitory.length+' inhibitory inputs · '+links.length+' outgoing synapses · activity '+net.a[cell].toFixed(3))
 const words=detail.words.length?'Input examples from the neural vocabulary: '+detail.words.join(', ')+'. ':detail.sensory?'No matching neural vocabulary yet. ':''
 setText($('connections'),words+'This cell feeds signal '+detail.channel+' in the word predictor, shared by '+detail.shared+' cells including this one. No individual word meaning has been established. The chat decoder runs separately.\n\nOutgoing weights\n'+links.map(l=>'#'+l.id+'  '+(detail.inhibitory?'−':'+')+l.weight.toFixed(3)).join('   ·   '))
 setText($('eventName'),operation?.kind||'No chat operation yet')
 setText($('evidence'),operation?.labels.join('\n')||'')
}
function paint(){
 if($('welcome').hidden||!surface.clientWidth||!net?.a.length)return
 const density=Math.min(2,devicePixelRatio||1),width=surface.clientWidth,height=surface.clientHeight
 surface.width=width*density;surface.height=height*density
 const context=surface.getContext('2d')
 context.scale(density,density)
 const columns=32,rows=Math.ceil(net.a.length/columns)
 const spacing=Math.min((width-24)/columns,(height-24)/rows)
 context.fillStyle='#15151e'
 context.fillRect(0,0,width,height)
 const positions=Array.from(net.a,(_,id)=>({
  id,
  x:width/2+panX+(id%columns-(columns-1)/2)*spacing*zoom,
  y:height/2+panY+(Math.floor(id/columns)-(rows-1)/2)*spacing*zoom
 }))
 const color=id=>net.types[id]?'#ffac8d':id<96?'#b9adff':'#78d8dc'
 const root=positions[cell],targets=new Set()
 for(const {id,weight} of linksFrom(cell)){
  targets.add(id)
  const target=positions[id]
  if(!target||target===root)continue
  const angle=Math.atan2(target.y-root.y,target.x-root.x)
  const endX=target.x-Math.cos(angle)*5,endY=target.y-Math.sin(angle)*5
  context.strokeStyle=color(cell)
  context.globalAlpha=.28+Math.min(.5,weight*.09)
  context.lineWidth=Math.min(3,.6+weight*.35)
  context.beginPath();context.moveTo(root.x,root.y);context.lineTo(endX,endY)
  for(const sign of [-1,1]){
   context.moveTo(endX,endY)
   context.lineTo(endX-5*Math.cos(angle+sign*.5),endY-5*Math.sin(angle+sign*.5))
  }
  context.stroke()
 }
 hit=[]
 for(const point of positions){
  if(point.x<0||point.x>width||point.y<0||point.y>height)continue
  const selected=point.id===cell
  const radius=selected?5:Math.min(4,Math.max(1.3,spacing*zoom*.23))
  context.globalAlpha=selected||targets.has(point.id)?1:.68
  context.fillStyle=color(point.id)
  context.beginPath();context.arc(point.x,point.y,radius,0,Math.PI*2);context.fill()
  if(selected||zoom>=3){
   context.font='10px system-ui'
   context.fillStyle='#eee'
   context.fillText('#'+point.id,point.x+6,point.y-4)
  }
  hit.push({...point,r:radius})
 }
 setText($('mapScale'),net.a.length+' neurons · '+Math.round(zoom*100)+'%')
 describeCell()
}
function zoomMap(scale,x=surface.clientWidth/2,y=surface.clientHeight/2){
 const next=Math.min(12,Math.max(1,zoom*scale)),ratio=next/zoom
 panX=next===1?0:(panX+surface.clientWidth/2-x)*ratio+x-surface.clientWidth/2
 panY=next===1?0:(panY+surface.clientHeight/2-y)*ratio+y-surface.clientHeight/2
 zoom=next
 paint()
}
$('zoomIn').onclick=()=>zoomMap(1.5)
$('zoomOut').onclick=()=>zoomMap(1/1.5)
$('zoomFit').onclick=()=>zoomMap(0)
surface.addEventListener('wheel',event=>{
 if(!mapOpen||(!event.ctrlKey&&!event.metaKey))return
 event.preventDefault()
 zoomMap(Math.exp(-event.deltaY*.008),event.offsetX,event.offsetY)
},{passive:false})
surface.onpointerdown=event=>{
 if(!event.isPrimary||event.button!==0){drag=null;return}
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,panX,panY,moved:false}
 surface.setPointerCapture(event.pointerId)
}
surface.onpointermove=event=>{
 if(drag?.id!==event.pointerId)return
 const x=event.clientX-drag.x,y=event.clientY-drag.y
 if(Math.hypot(x,y)>5)drag.moved=true
 if(zoom===1||!drag.moved)return
 panX=Math.max(-surface.clientWidth*zoom/2, Math.min(surface.clientWidth*zoom/2,drag.panX+x))
 panY=Math.max(-surface.clientHeight*zoom/2, Math.min(surface.clientHeight*zoom/2,drag.panY+y))
 paint()
}
surface.onpointercancel=()=>{drag=null}
surface.onpointerup=event=>{
 if(drag?.id!==event.pointerId)return
 const wasDrag=drag.moved
 drag=null
 if(!wasDrag)pickCell(event)
}
$('prevCell').onclick=()=>selectCell(cell-1)
$('nextCell').onclick=()=>selectCell(cell+1)
$('cellId').onchange=()=>selectCell(Number($('cellId').value))
function pickCell(e){
 const box=surface.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
 const best=hit.map(p=>({...p,d:Math.hypot(x-p.x,y-p.y)})).filter(p=>p.d<=Math.max(10,p.r+2)).sort((a,b)=>a.d-b.d)[0]
 if(!mapOpen)$('mapButton').click()
 if(best)selectCell(best.id)
}
surface.onkeydown=e=>{
 if(e.key==='+'||e.key==='='){e.preventDefault();zoomMap(1.5)}
 if(e.key==='-'){e.preventDefault();zoomMap(1/1.5)}
 if(e.key==='0'){e.preventDefault();zoomMap(0)}
 if(e.key==='Enter'&&!mapOpen)$('mapButton').click()
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selectCell(cell+(e.key==='ArrowLeft'?-1:1))}
}
new ResizeObserver(paint).observe(surface)
if(chatLens)chatLens.hidden=true

// Attach a replayable demonstration to this reply only. History restores
// text without starting old animations again.
function showMotion(steps){
 const host=$('messages').lastElementChild
 if(!host?.classList.contains('organism'))return
 const button=document.createElement('button'),icon=document.createElement('img')
 button.type='button'
 button.className='motionReplay'
 button.setAttribute('aria-label','Replay '+steps.join(', '))
 icon.src='./icons/neuron-192.png'
 icon.alt=''
 button.append(icon,document.createTextNode('Replay'))
 host.append(button)
 const play=async()=>{
  if(button.disabled)return
  button.disabled=true
  try{
   for(const step of steps){
    if(!button.isConnected)break
    const frames=[]
    for(let i=0;i<=32;i++){
     const t=i/32,air=4*t*(1-t),wave=Math.sin(t*Math.PI*4)
     let x=0,y=0,r=0,s=1,opacity=1,axis='Z'
     switch(step){
      case 'flip':case 'backflip':y=-30*air;r=(step==='flip'?360:-360)*t;break
      case 'roll':x=24*Math.sin(Math.PI*t);r=360*t;break
      case 'spin':axis='Y';r=360*t;break
      case 'jump':y=-32*air;break
      case 'bounce':y=-25*Math.abs(Math.sin(2*Math.PI*t));break
      case 'shake':x=10*wave; r=8*wave;break
      case 'nod':axis='X';r=35*Math.abs(wave);break
      case 'bow':axis='X';r=60*air;y=9*air;break
      case 'pulse':s+=.25*air;break
      case 'blink':opacity=1-air;break
     }
     frames.push({transform:'perspective(240px) translate('+x+'px,'+y+'px) rotate'+axis+'('+r+'deg) scale('+s+')',opacity})
    }
    await icon.animate(frames,{duration:760}).finished
   }
  }finally{button.disabled=false}
 }
 button.onclick=play
 $('messages').scrollTop=$('messages').scrollHeight
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
}
