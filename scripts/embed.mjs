import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
let h=read('index.html'),a=h.indexOf('WORKER=')+7,b=h.indexOf(';\nlet worker'),w=JSON.parse(h.slice(a,b))
function replace(s,name,path){
 const start='/* '+name+' */',end='/* END '+name+' */',i=s.indexOf(start),j=s.indexOf(end,i)
 if(i<0||j<i)throw Error(name)
 return s.slice(0,i)+start+'\n'+read(path)+'\n'+s.slice(j)
}
w=replace(w,'TRANSFER','src/transfer.js')
w=replace(w,'AFFECT','src/affect.js')
w=replace(w,'ACTIONS','src/actions.js')
w=replace(w,'CONVERSATION','src/conversation.js')
w=replace(w,'REASONING','src/reasoning.js')
w=replace(w,'CIRCUIT','src/circuit.js')
w=replace(w,'DIAGNOSTICS','src/diagnostics.js')
h=h.slice(0,a)+JSON.stringify(w)+h.slice(b)
if(h.includes('/* STUDIO */'))h=replace(replace(h,'STUDIO','src/studio.js'),'STYLE','src/studio.css')
fs.writeFileSync('index.html',h)
