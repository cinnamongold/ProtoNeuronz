import {readFileSync,writeFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/native-language.js',import.meta.url),'utf8');
const model=new Function(source+'\nreturn nativeLanguage()')();
const before=model.evaluate();const after=model.train(16);const checkpoint=model.checkpoint();model.load(checkpoint);console.log(JSON.stringify({before,after,quantized:model.evaluate(),parameters:model.parameters,vocabulary:model.vocabulary},null,2));
if(process.argv.includes('--write')){
 const path=new URL('../index.html',import.meta.url),html=readFileSync(path,'utf8'),start=html.indexOf('WORKER=')+7,end=html.indexOf(';\nlet worker',start);
 let worker=JSON.parse(html.slice(start,end)),a=worker.indexOf('/* PNZ_NATIVE_BEGIN */'),b=worker.indexOf('/* PNZ_NATIVE_END */',a);
 if(a<0||b<0)throw Error('Native source embedding not found');
 worker=worker.slice(0,a)+'/* PNZ_NATIVE_BEGIN */\n'+source.trim()+'\n'+worker.slice(b);
 const c=worker.indexOf('const PNZ_NATIVE_CHECKPOINT='),d=worker.indexOf(';\n',c);
 if(c<0||d<0)throw Error('Checkpoint embedding not found');
 worker=worker.slice(0,c)+'const PNZ_NATIVE_CHECKPOINT='+JSON.stringify(checkpoint)+worker.slice(d);
 new Function(worker);
 writeFileSync(new URL('../src/native-checkpoint.json',import.meta.url),JSON.stringify(checkpoint));
 writeFileSync(path,html.slice(0,start)+JSON.stringify(worker)+html.slice(end));
}
