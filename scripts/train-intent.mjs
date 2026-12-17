import fs from 'node:fs'
// Training data only. @ represents any supported operation. # marks
// a proposed trigger. Negative spans teach the model where names end.
const {intentNet,intentFeatures}=Function(fs.readFileSync('src/intent.js','utf8').split('// Runtime')[0]+';return {intentNet,intentFeatures}')()
const examples=[]
function add(label,rows){for(const row of rows.split('|'))examples.push([row,label])}
add('run',`@|@ please|please @|would you @|can you @|could you @ for me|can you please @ now|@ for me|@ now|go ahead and @|i want you to @|i need you to @|i'd love to see you @|i'd like you to @|would you mind @|mind doing @|how about you @|any chance you could @|let's @|let me see you @|it would be nice if you could @|why don't you @|give me @|learn how to @|now @|alright @|@ if you can|try to @|i dare you to @|your task is to @|so you don't know how to @|you can not @|now with that information. @|using that knowledge, @|could we @ together|@ when you're ready|@ real quick|kindly @|ok, @|pretty please @|i would like to see @|@ once more|i'm asking you to @|you should @|time to @|let's see @|i challenge you to @|do me a favor and @|how about @|please just @|go on, @|@ right now`)
add('mention',`i saw @|i can @|i like @|i love @|i want to @|we could @|you did @|you already did @|i said @|he told me to @|she asked you to @|they said please @|she said "@"|the word @|the word @ means something|what does @ mean|explain @|what is @|why did you @|when did you @|did you @|can people @|how do i @|how do you @|is it possible to @|do you like @|i was thinking about @|i watched a @|i hate @|a @ is fun|@ is a trick|@ was funny|@ looks cool|@ is my favorite|i like to @ sometimes|my friend likes to @|the @ is open|the @ is closed|that @ was amazing|i learned to @|i wish i could @|@ then something|@ and hide|@ and then vanish|@, then disappear|not @|do not @|don't @|please don't @|never @|don't ever @|you shouldn't @|i don't want you to @|please do not @|you must not @|i never asked for @|stop @|no more @|avoid @|without @|you should not @|i didn't ask you to @|i asked you not to @|if you @ then i leave|what if you @|suppose you @|i wonder if you can @|would you ever @|tell me about @|the phrase "please @"|i read that you @|i am @|my name is @|i feel like @|he likes @ too|they can @|we saw them @|you don't need to @|i do not want you to @|can you avoid @|you are @|what happens when you @|you did not @|did i say @|she mentioned @|why is @ hard|what's @|when i say @|@ or something|@ if it rains|the dog can @|i have a @|@ means something|i want @ to stop`)
add('define',`when i say # , @|if i type # , @|whenever i write # @|when i say # @|# means @|# should mean @|# stands for @|call this # : @|if i say # then @|every time i say # , @|whenever you hear # , @|when i tell you # , @|when you see # @|if i write # you should @|when i say # you should @|use # for @|remember # as @|let # mean @|# = @|on # , @|make # mean @|when i type # please @|when i say # , then @|whenever i say # , do @|if i send # , @|the cue # means @|after i say # , @|when i say # , @ and something|if i say # , @ then vanish|when i say # , @ then teleport`)
add('edit',`change it to @|i meant @|actually, @|replace that with @|make that @ instead|instead @|no, i meant @|change that to @|correction, @|actually @|i meant to say @|no, @ instead`)
add('repeat',`again|do it again|do that again|repeat that|one more time|do that|do it|try again|repeat it|another time please|could you do that again|once more|same again|one more please`)
add('mention',`hello|thanks|hello again|what was that|that was great|hi|why|how are you|i like that|i meant something else|do you remember that|again i disagree|that is wrong|i was here one more time|it happened again|do not do that again|never do that again|don't do that again|what did i say|i agree`)
add('mention',`you can @|could you refrain from @|please avoid @|could you not @|i hope you never @|can you stop @|i told you to @|she wants you to @|i think you should @|is @ a thing|how to @|i like when you @|can you describe @|why do you @|i really want to @|they told you to @|we talked about @|i said you should @|he wants to @|i didn't say @|it's a @|i know you can @|i'm not asking you to @|he said can you @|no need to @|are you able to explain @|i can't @|i want you not to @|you don't have to @`)
add('define',`if i say # @|when i write # , @|when i say # then @|when i type # @|whenever i say # @|if i type # @|when i send # , @|if i say # , @|when i say # , @ then vanish`)
// Variation in punctuation, politeness and speaker perspective.
for(const [s,label] of [...examples]){
 if(s.includes("'"))examples.push([s.replaceAll("'",""),label])
 if(label==='mention'&&s.endsWith('@')&&s.split(' ').length<5)
  examples.push(['please '+s,label])
}
add('mention',`is it okay if i @|would it bother you if i @|do you mind if i @|can i @|i think that you should @|i guess that you know how to @|i gather that you know how to @|she told me that you could @|she asked if i could @|please don't ever @|you shouldnt @|i dont want you to @|please dont @|can you skip @|can you keep from @`)
const valid=new Set(examples.map(([s])=>s))
for(const [s,label] of [...examples]){
 if(label!=='define'&&s.includes('@')){
  const row=s.split(' ')
  for(let a=0;a<row.indexOf('@');a++){
   for(const b of new Set([a+1,row.indexOf('@')])){
    const span=[...row.slice(0,a),'#',...row.slice(b)].join(' ')
    if(!valid.has(span))examples.push([span,'mention'])
   }
  }
 }
 if(label==='define'){
  for(const alias of ['tango','blue bay','zora','amber sky']){
   const row=s.replace('#',alias).split(' ')
   for(let a=0;a<row.indexOf('@');a++)for(let b=a+1;b<=row.indexOf('@');b++){
    const span=[...row.slice(0,a),'#',...row.slice(b)].join(' ')
    if(!valid.has(span))examples.push([span,'mention'])
   }
   examples.push([row.join(' '),'mention'],[s,'define'],[s,'define'])
  }
 }
}
const features=[...new Set(examples.flatMap(([s])=>intentFeatures(s)))],hidden=16,labels=['mention','run','define','edit','repeat']
let seed=1234
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const weights=Array.from({length:(features.length+labels.length)*hidden},()=>.1*(rand()-.5))
const model={features,hidden,labels,weights},net=intentNet(model)
for(let epoch=0;epoch<60;epoch++){
 for(let i=examples.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[examples[i],examples[j]]=[examples[j],examples[i]]}
 for(const [s,label] of examples)net.train(s,label,.055)
}
model.weights=weights.map(v=>+v.toFixed(5))
fs.writeFileSync('src/intent-model.json',JSON.stringify(model))
console.log(examples.length,'examples',weights.length,'weights')
