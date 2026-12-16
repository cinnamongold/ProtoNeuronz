// Mirrors the WASM feature and stimulus routing. Checked against the binary by tests/circuit.mjs.
function mixCell(x){
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return (x^(x>>>16))>>>0
}
function stimulusCells(word){
 const code=hash(word)
 return Array.from({length:8},(_,j)=>mixCell((code+Math.imul(j,0x9e3779b9))>>>0)%96)
}
function cellFunction(id){
 const inhibitory=!!e.cell_type(id),sensory=id<96,channel=mixCell(id+1)%F
 const role=sensory?'Input neuron':inhibitory?'Inhibitory neuron':'Excitatory neuron'
 const purpose=(sensory?'Receives part of the input pattern for many different tokens. ':id>=160?'Joined as the network grew. ':'Receives signals from other neurons. ')+(inhibitory?'When it fires, it makes its targets less likely to fire.':'When it fires, it makes its targets more likely to fire.')
 return {role,purpose,channel,sensory,inhibitory}
}
function cellDetail(id){
 if(!Number.isInteger(id)||id<0||id>=e.count())return
 const role=cellFunction(id)
 const words=role.sensory?vocab.filter(v=>!v.t.startsWith('<')&&stimulusCells(v.t).includes(id)).sort((a,b)=>b.n-a.n).slice(0,4).map(v=>v.t):[]
 const shared=Array.from({length:e.count()},(_,i)=>i).filter(i=>mixCell(i+1)%F===role.channel).length
 send('cell_detail',{id,...role,words,shared})
}
