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
 const lead=excitatory[0],brake=inhibitory[0]
 const targets=[...new Set(links.map(l=>l.id))]
 const names=detail.words.map(w=>'“'+w+'”')
 const list=items=>items.length<2?items.join(''):items.slice(0,-1).join(', ')+' and '+items.at(-1)
 const intro=detail.sensory
  ?names.length?'Words like '+list(names)+' send a signal here. Each word also reaches other cells.':'This cell receives part of the pattern for incoming words. I haven’t recorded an example for it yet.'
  :lead?'This cell listens to other cells. The strongest push comes from #'+lead.id+'.':'This cell listens to the network’s background activity.'
 const push=detail.sensory&&lead?'#'+lead.id+' gives it the strongest push.':''
 const stop=brake?'#'+brake.id+' is the strongest brake.':'No other cell currently sends it a braking signal.'
 const active=!live?'The simulation is paused.':net.a[cell]>=1?'It has fired recently.':net.a[cell]>0.05?'Its last burst is fading.':'It’s quiet right now.'
 const output='When enough signals build up, it fires. That makes '+list(targets.slice(0,3).map(id=>'#'+id))+' '+(detail.inhibitory?'less':'more')+' likely to fire. Its strongest link goes to #'+targets[0]+'.'
 setText($('cellRole'),'#'+cell+' · '+detail.role+' · '+(live?'Running':'Paused'))
 setText($('purpose'),[intro,push,stop,output].filter(Boolean).join(' '))
 setText($('wiring'),active+' '+new Set(incoming.map(l=>l.id)).size+' cells feed into it. It reaches '+targets.length+' others.')
 setText($('connections'),'This cell helps predict the next word. It shares signal '+detail.channel+' with '+(detail.shared-1)+' other cells. A single cell doesn’t choose a chat reply or control a feeling.\n\nLink strengths\n'+links.map(l=>'#'+l.id+'  '+(detail.inhibitory?'−':'+')+l.weight.toFixed(3)).join('   ·   '))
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
// The icon plays expressions locally. Only the fixed paths below are used.
const expressionsUI={
 cry:['M12 34Q24 21 36 34','M8 13L17 16M31 16L40 13'],
 smile:['M12 27Q24 40 36 27','M10 16h4M34 16h4'],
 laugh:['M12 25Q24 45 36 25Z','M8 17Q13 8 18 17M30 17Q35 8 40 17'],
 frown:['M12 34Q24 21 36 34','M9 17h5M34 17h5'],
 tremble:['M13 31l5 -4 6 5 6 -5 5 4','M12 14v5M36 14v5'],
 blush:['M18 29Q24 35 30 29','M8 17h8M32 17h8'],
 sigh:['M17 30h14','M8 17h8M32 17h8'],
 cheer:['M11 25Q24 46 37 25Z','M8 18Q13 6 18 18M30 18Q35 6 40 18'],
 glare:['M15 32Q24 27 33 32','M8 12L18 18M30 18L40 12']
}
function faceFor(step){
 const face=document.createElementNS('http://www.w3.org/2000/svg','svg')
 face.setAttribute('viewBox','0 0 48 48')
 face.setAttribute('width',48);face.setAttribute('height',48)
 face.setAttribute('aria-label',step)
 face.innerHTML='<circle cx="24" cy="24" r="23" fill="#262636" stroke="#aaa5df"/><path d="'+expressionsUI[step].join(' ')+'" fill="none" stroke="#eeeaff" stroke-width="3" stroke-linecap="round"/>'
 if(step==='cry'||step==='blush'){
  const drops=document.createElementNS(face.namespaceURI,'path')
  drops.setAttribute('d',step==='cry'?'M10 21v6M38 21v6':'M8 23h6M34 23h6')
  drops.setAttribute('stroke',step==='cry'?'#78caff':'#f594bc')
  drops.setAttribute('stroke-width','4');drops.setAttribute('stroke-linecap','round')
  face.append(drops)
  if(step==='cry')drops.animate([{transform:'translateY(0)'},{transform:'translateY(14px)',opacity:0}],{duration:600,iterations:2})
 }
 return face
}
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
    if(Object.hasOwn(expressionsUI,step)){
     const face=faceFor(step)
     button.firstChild.replaceWith(face)
     const wave=step==='laugh'||step==='cheer'||step==='tremble'
     await face.animate([{transform:'translateY(0)'},{transform:'translateY('+(wave?-5:3)+'px)'},{transform:'translateY(0)'}],{duration:wave?300:1200,iterations:wave?4:1}).finished
     continue
    }
    if(button.firstChild!==icon)button.firstChild.replaceWith(icon)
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

// A correction concerns this phrasing, never a generic thumbs-up on a reply.
let intentControl
function offerLabel(m){
 intentControl?.remove()
 const host=$('messages').lastElementChild
 if(!host?.classList.contains('organism'))return
 const button=document.createElement('button')
 button.className='intentCorrection'
 button.type='button'
 button.dataset.turn=String(m.id)
 button.textContent=m.run?'I was only mentioning it':'I meant that as a command'
 button.onclick=()=>{
  button.disabled=true
  post('labelIntent',{id:m.id,label:Number(!m.run)})
 }
 intentControl=button
 host.append(button)
 $('messages').scrollTop=$('messages').scrollHeight
}
function confirmLabel(m){
 if(intentControl?.dataset.turn===String(m.id))intentControl.textContent=m.label?'Learned as a request':'Learned as a mention'
}

// A gap is an editable learning opportunity, not a generated chat turn.
function showGap(div){
 const question=div.previousElementSibling?.textContent
 const turn=div.previousElementSibling
 const prompt=turn&&Array.from(turn.childNodes).slice(1).map(n=>n.textContent).join('')
 if(!question||!prompt||prompt.length>300||prompt.includes('=>'))return
 const button=document.createElement('button')
 button.type='button'
 button.className='intentCorrection'
 button.textContent='Teach a reply'
 button.onclick=()=>{
  const field=$('text')
  if(field.value.trim())return field.focus()
  field.value='teach: '+prompt+' => '
  field.dispatchEvent(new Event('input',{bubbles:true}))
  field.focus()
 }
 div.append(button)
}
