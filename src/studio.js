let mapOpen=false,operation=null,records={},yaw=-.16,tilt=.15,cloud
const surface=$('cortex')
function resetMap(n){
 mapOpen=false;operation=null;records={};$('welcome').hidden=!!n
 $('mapButton').setAttribute('aria-pressed','false')
 $('intro').hidden=false;$('mapInfo').hidden=true
 $('researchAllowed').checked=false;$('webToggle').textContent='Wikipedia · Off'
 if(!n)requestAnimationFrame(paint)
}
function receiveMap(m){
 if(m.memory)records=m.memory
 if(m.kind)operation=m
 if($('memoryDialog').open){if(m.memory)listMemory();else post('memory_view')}
 if(mapOpen)paint()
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
 if(!$('welcome').hidden)paint()
}
$('more').onclick=()=>{
 const open=$('extras').hidden;$('extras').hidden=!open;$('more').setAttribute('aria-expanded',open)
}
$('webToggle').onclick=()=>{
 const enable=!$('researchAllowed').checked
 if(enable&&!confirm('Allow Wikipedia this session? Explicit lookups send the requested topic. Unknown questions about built-in public science and education topics can also send that topic automatically. Chat history stays local.'))return
 $('researchAllowed').checked=enable
 post('research_permission',{value:enable,auto:enable})
 $('webToggle').textContent=enable?'Wikipedia · On':'Wikipedia · Off'
}
$('researchAllowed').addEventListener('change',()=>{$('webToggle').textContent=$('researchAllowed').checked?'Wikipedia · Explicit only':'Wikipedia · Off'})
for(const b of document.querySelectorAll('[data-draft]'))b.onclick=()=>{
 if(b.dataset.draft.startsWith('Look')&&!$('researchAllowed').checked)$('webToggle').click()
 $('text').value=b.dataset.draft;$('text').focus()
}
document.addEventListener('click',e=>{
 if(!$('extras').hidden&&!e.target.closest('#extras,#more')){$('extras').hidden=true;$('more').setAttribute('aria-expanded','false')}
})
// Static cortex geometry. Fold depth is distance from a warped cell boundary.
// Only the overlay encodes worker events. No idle frames or simulated spikes.
function geometry(){
 let seed=37
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const {sin,cos,sqrt,abs}=Math,pts=[]
 for(const side of [-1,1]){
  const seeds=Array.from({length:94},()=>[rand()*2.6-1.3,rand()*1.7-.85,rand()*.95])
  for(let i=0;i<23000;i++){
   const t=rand()*6.283,v=rand()*2-1,r=sqrt(1-v*v)
   let x=1.14*r*cos(t),z=.48*(1+r*sin(t)),y=.78*v+.06*x
   y-=.13*Math.exp(-((x+.24)**2)*10)*Math.max(0,-v)
   y+=.19*Math.max(0,-v)*Math.max(x,0)
   const a=x+.082*sin(8*y+3*x+z*5)+.035*sin(z*13-y*15),b=y+.075*sin(8*x+5*z)+.028*cos(x*17+y*7)
   let d=8,e=8
   for(const p of seeds){
    const k=(p[0]-a)**2+(p[1]-b)**2+(p[2]-z)**2
    if(k<d){e=d;d=k}else if(k<e)e=k
   }
   const fold=1-Math.exp(-14*(sqrt(e)-sqrt(d)))
   const groove=Math.exp(-((y+.18-.23*x-.06*sin(7*x))**2)*430)*Math.min(1,Math.max(0,1.4+x*3))
   const f=.9+.11*fold-.095*groove
   pts.push([x*f,y*f,side*(z*f+.018),(.04+.96*fold**1.25)*(1-.83*groove),rand()])
  }
  for(let i=0;i<3800;i++){
   const v=2*rand()-1,t=rand()*6.283,r=sqrt(1-v*v),ridge=.5+.45*cos(43*v+sin(t*3))
   pts.push([.54+.38*r*cos(t),-.58+.255*v,side*(.21+.22*r*sin(t)),ridge*.72,rand()])
  }
 }
 for(let i=0;i<2200;i++){
  const v=rand(),t=rand()*6.283
  pts.push([.18+.145*v+.13*cos(t)*(1-.55*v),-.52-.475*v,.14*sin(t)*(1-.55*v),.42,rand()])
 }
 return pts
}
function paint(){
 if($('welcome').hidden||!surface.clientWidth)return
 cloud??=geometry()
 const g=surface.getContext('2d'),d=Math.min(devicePixelRatio||1,2)
 const w=surface.width=surface.clientWidth*d,h=surface.height=surface.clientHeight*d
 const scale=Math.min(w/2.65,h/2.14),ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
 const palette=Array.from({length:48},(_,i)=>'rgba('+(134+2*i)+','+(114+2.5*i)+',255,'+(.009+i*.019)+')')

 for(let i=0;i<cloud.length;i++){
  const [x,y,z,fold,noise]=cloud[i],u=z*ca-x*sa,depth=u*ct+y*st
  const px=w*.5+(x*ca+z*sa)*scale,py=h*.45-(y*ct-u*st)*scale
  const light=(.76+.42*depth+.24*y-.12*x)*fold*(depth<-.1?.12:1)
  const size=(.65+noise*1.15)*scale/162
  g.fillStyle=palette[Math.max(0,Math.min(47,Math.floor(light*47)))]
  g.fillRect(px,py,size,size)
 }
 if(!mapOpen)return
 $('eventName').textContent=operation?.summary?.includes('→')?operation.summary:operation?.kind||'No activity yet'
 $('evidence').textContent=operation?.labels.join('\n')||'Send a message to see the next operation.'
 if(!operation)return
 const path=operation.labels.map(s=>{
  let k=0;for(const ch of s)k=(Math.imul(k,31)+ch.charCodeAt(0))>>>0
  const [x,y,z]=cloud[k%cloud.length],u=z*ca-x*sa
  return [w*.5+(x*ca+z*sa)*scale,h*.45-(y*ct-u*st)*scale]
 })
 g.strokeStyle='#9af8ec';g.lineWidth=d*1.4;g.beginPath()
 for(const [x,y] of path)g.lineTo(x,y)
 g.stroke()
 for(const [x,y] of path){g.fillStyle='#99ffeb44';g.beginPath();g.arc(x,y,10*d,0,7);g.fill();g.fillStyle='#bdfff6';g.beginPath();g.arc(x,y,4*d,0,7);g.fill()}
}
let drag=null,frame=0
function rotate(x,y){
 yaw+=x;tilt=Math.max(-1.5,Math.min(1.5,tilt+y))
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})
}
surface.onpointerdown=e=>{surface.setPointerCapture(e.pointerId);drag=e}
surface.onpointermove=e=>{if(drag){rotate((e.clientX-drag.clientX)*.01,(e.clientY-drag.clientY)*.01);drag=e}}
surface.onlostpointercapture=()=>drag=null
surface.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();rotate(e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0,e.key==='ArrowUp'?-.14:e.key==='ArrowDown'?.14:0)}}
new ResizeObserver(paint).observe(surface)
if(chatLens)chatLens.hidden=true
