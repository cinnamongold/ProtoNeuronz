// The portable build has no update server. Browser storage depends on file URL support.
import fs from 'node:fs'
const page=fs.readFileSync('index.html','utf8')
 .replace('<link rel="manifest" href="./manifest.webmanifest">','')
 .replaceAll(/\.\/icons\/neuron-\d+\.(png|webp)/g,(path,ext)=>'data:image/'+ext+';base64,'+fs.readFileSync(path).toString('base64'))
 .replace('async function checkUpdate(force=false){',"async function checkUpdate(force=false){if(location.protocol==='file:')return;")
new Function(page.split('<script>')[1].split('</script>')[0])
new Function(JSON.parse(page.split('WORKER=')[1].split(';\nlet worker')[0]))
fs.writeFileSync(process.argv[2]||'ProtoNeuronz-0.8.14.html',page)
