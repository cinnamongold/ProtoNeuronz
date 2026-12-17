// Translate clauses into learned predicates. Vocabulary comes from the clauses,
// while the grammar handles subjects, conjunction, modality and shared references.
let conversationFocus = null
let previousGoal = null
const subjectPronouns = /^(?:they|he|she|it|that person|that item|the same person)$/
const genericSubject = /^(?:someone|somebody|anyone|a person|a worker|a member)$/
const relationVerbs = new Map([
  ['is','is'],['are','is'],['has','have'],['does','do'],
  ['goes','go'],['carries','carry'],['passes','pass']
])
function baseVerb(verb){
  if(relationVerbs.has(verb))return relationVerbs.get(verb)
  if(/[^aeiou]ies$/.test(verb))return verb.slice(0,-3)+'y'
  if(/(?:ches|shes|sses|xes|zzes)$/.test(verb))return verb.slice(0,-2)
  return verb.replace(/(?<!s)s$/,'')
}
function clauseText(text){
  return text.toLowerCase().replace(/[’]/g,"'").trim()
    .replace(/[.?!]+$/,'').replace(/\b(can't|cannot)\b/g,'can not')
    .replace(/\bdoesn't\b/g,'does not').replace(/\bisn't\b/g,'is not')
    .replace(/\bwon't\b/g,'will not').replace(/\s+/g,' ')
}
function nounTerm(phrase){
  return phrase.trim().replace(/^(?:the|a|an) /,'').replace(/\s+/g,'-')
}
function renderClause(atom){
  const [subject,object]=atom.args.map(term=>term.replaceAll('-',' '))
  const predicate=atom.name.replaceAll('_',' ')
  const [verb,...particle]=predicate.split(' ')
  const singular=subject==='both'?verb:verb==='have'?'has':/[^aeiou]y$/.test(verb)?verb.slice(0,-1)+'ies':/(?:s|sh|ch|x|z|o)$/.test(verb)?verb+'es':verb+'s'
  const relation=predicate==='is'?'is'+(atom.negative?' not':''):
    verb==='can'?(atom.negative?'cannot':'can')+' '+particle.join(' '):
    [atom.negative?'does not '+verb:singular,...particle].join(' ')
  const sentence=[subject,relation,object].filter(Boolean).join(' ')
  return sentence[0].toUpperCase()+sentence.slice(1)
}
function parseClause(input, context={}, query=false){
  let text=clauseText(input), modal='', negative=false, copula=false
  if(/^(?:can|could|will|would|does|do|is|are) /.test(text)&&query){
    const space=text.indexOf(' ')
    const auxiliary=text.slice(0,space)
    text=text.slice(space+1)
    if(['is','are'].includes(auxiliary)){
      copula=true
    }else if(['can','could'].includes(auxiliary))modal='can_'
  }
  // Recognize a full, previously seen subject before falling back to a single noun.
  const familiar=[context.subject,conversationFocus?.subject,...(context.entities||[])].filter(value=>value&&!value.startsWith('?')).map(value=>value.replaceAll('-',' '))
  const complete=familiar.sort((a,b)=>b.length-a.length).find(value=>text.startsWith(value+' '))
  const match=text.match(/^(that person|that item|the same person|a person|a worker|a member|[a-z0-9][\w-]*) (.+)$/)
  if(!match)return null
  const subjectText=complete||match[1]
  let rest=complete?text.slice(complete.length+1):match[2]
  if(copula)rest='is '+rest
  let subject
  if(subjectPronouns.test(subjectText))subject=context.subject||conversationFocus?.subject
  else if(context.rule&&genericSubject.test(subjectText))subject='?subject'
  else if(subjectText==='who'&&query)subject='?answer'
  else subject=nounTerm(subjectText)
  if(!subject)return null
  if(rest.startsWith('can ')){modal='can_';rest=rest.slice(4)}
  rest=rest.replace(/^(?:does|do|will) /,'')
  if(rest.startsWith('not ')){negative=true;rest=rest.slice(4)}
  const verb=rest.match(/^([a-z]+)(?: |$)/)?.[1]
  if(!verb || /^(?:a|an|the|actually|maybe|well|probably|not|who|what|why|how|when)$/.test(verb))return null
  rest=rest.slice(verb.length).trim()
  if(rest.startsWith('not ')){negative=true;rest=rest.slice(4)}
  const preposition=rest.match(/^(in|at|to|with|from|for|under|over) /)?.[0]||''
  rest=rest.slice(preposition.length)
  const name=modal+baseVerb(verb)+(preposition?'_'+preposition.trim():'')
  const args=[subject]
  if(rest){
    const reference=rest.match(/^(?:that|the same) (.+)$/)?.[1]
    const indefinite=rest.match(/^(?:a|an) (.+)$/)?.[1]
    const label=indefinite&&nounTerm(indefinite)
    let object
    if(context.rule&&reference)object=context.objects.get(nounTerm(reference))
    else if(context.rule&&label){
      object=context.objects.get(label)
      if(!object&&context.bind){
        object=(context.references.has(label)||preposition)?'?type_'+label.replaceAll('-','_'):label
        context.objects.set(label,object)
        if(object.startsWith('?'))context.types.set(object,label)
      }else if(!object&&!context.references.has(label)){
        object=label
      }
    }else object=nounTerm(rest)
    if(!object)return null
    args.push(object)
  }
  return readAtom((negative?'!':'')+name+'('+args.join(',')+')',true)
}
function parseClauses(text, context){
  const result=[]
  for(const part of text.split(/\s+and\s+/)){
    const expanded=/^(?:[a-z]+s|can|does|is|has)\s/.test(part)&&result.length?
      (context.subject==='?subject'?'they':context.subject?.replaceAll('-',' '))+' '+part:part
    const atom=parseClause(expanded,context)
    if(!atom)return null
    context.subject=atom.args[0]
    result.push(atom)
  }
  return result
}
function naturalRules(){
  return learnedLogic.map(readLesson).filter(Boolean)
}
function knownPredicate(atom, entries){
  return entries.some(entry=>[entry.fact,entry.conclusion,...(entry.premises||[])].some(
    candidate=>candidate?.name===atom.name&&candidate.args.length===atom.args.length
  ))
}
function teachClause(statement,original){
  const result=reasonTurn('learn logic: '+statement)
  if(result.kind==='teaching'){
    result.text=original
    result.episodes=[original]
  }
  return result
}
function naturalTurn(raw){
  const text=clauseText(raw)
  const rule=text.match(/^if (.+?),\s*(?:then )?(.+)$/) ||
    text.match(/^if (.+?) then (.+)$/)
  const generic=text.match(/^(?:anyone|someone|a person) who (.+?) (can .+)$/)
  if(generic&&!rule)return naturalTurn('if someone '+generic[1]+', then they '+generic[2])
  if(rule&&!/\?$/.test(raw.trim())){
    const references=new Set([...rule[1].matchAll(/\b(?:a|an) (.+?)(?= and |$)/g)]
      .map(match=>match[1]).filter(label=>text.includes('that '+label)||text.includes('the same '+label)).map(nounTerm))
    const context={rule:true,bind:true,objects:new Map(),references,types:new Map()}
    const premises=parseClauses(rule[1],context)
    context.bind=false
    const conclusion=parseClause(rule[2],context)
    if(!premises||!conclusion)return {kind:'unknown',text:'I couldn’t resolve all the subjects or references in that rule. Which person or thing does each condition refer to?'}
    for(const [variable,label] of context.types)premises.push(readAtom('is('+variable+','+label+')',true))
    return teachClause(premises.map(formatAtom).join(' & ')+' -> '+formatAtom(conclusion),raw)
  }

  const explicitFact=text.match(/^(?:remember that|keep in mind that|make a note that) (.+)$/)
  if(explicitFact){
    const atoms=parseClauses(explicitFact[1],{})
    if(!atoms||atoms.some(atom=>atom.args.some(arg=>arg.startsWith('?'))))return {kind:'unknown',text:'I couldn’t identify a clear subject and relation to remember.'}
    if(learnedLogic.length+atoms.length>256)return {kind:'unknown',text:'Logic memory is full.'}
    for(const atom of atoms)teachClause(formatAtom(atom),raw)
    conversationFocus={subject:atoms.at(-1).args[0]}
    return {kind:'teaching',text:atoms.map(renderClause).join('. ')+'. I’ll remember that.',episodes:[raw]}
  }

  // Leave generic class membership to the taxonomy engine, even after
  // learning a rule that happens to introduce an 'is' predicate.
  if(/^(?:is|are) (?:a|an) /.test(text)||/^(?:a|an) .+ is /.test(text))return null
  const entries=naturalRules()
  if(!entries.length)return null
  const entities=[...new Set(entries.flatMap(entry=>[entry.fact,entry.conclusion,...(entry.premises||[])].flatMap(atom=>atom?.args||[])))].filter(arg=>!arg.startsWith('?'))
  // Keep each condition on the same candidate. An omitted modal in
  // "who can inspect and release" carries over to the second verb.
  const assign=text.match(/^(?:assign|allocate|match) (.+?) to (.+?)(?:[, ]+one (?:person )?per (?:job|task)|[, ]+one each)?$/)
  if(assign){
    const split=s=>s.split(/,\s*(?:and )?|\s+and\s+/)
    const people=[...new Set(split(assign[1]).map(nounTerm))]
    const jobs=split(assign[2]).map(label=>parseClause('who can '+label,{entities},true))
    if(!jobs.length||jobs.length>32||people.length>32||jobs.some(job=>!job||job.args[0]!=='?answer'))
      return {kind:'unknown',text:'Give me a list of people and up to 32 tasks, each starting with a verb.'}
    return solveLogic(null,[],{jobs,people,render:renderClause})
  }
  const selection=text.match(/^(?:who|which (?:people|person|of them)) (.+)$/)
  if(selection){
    const parts=selection[1].split(/,? (?:and|but) /)
    if(parts.length>1&&parts.length<=6){
      let modal=''
      const conditions=parts.map(part=>{
        part=part.replace(/^who /,'')
        if(/^can /.test(part))modal='can '
        else if(/^(?:does|is|has|[a-z]+s) /.test(part))modal=''
        else part=modal+part
        return parseClause('who '+part,{entities},true)
      })
      if(conditions.every(atom=>atom&&atom.args[0]==='?answer'&&knownPredicate(atom,entries)))
        return solveLogic(conditions[0],[],{render:renderClause,conditions})
    }
  }
  const comparison=text.match(/^(?:compare|what is the difference between|how do you compare) (.+?) (?:and|with|to) (.+)$/)
  if(comparison){
    const subjects=comparison.slice(1).map(nounTerm)
    if(subjects.every(subject=>entities.includes(subject)))return solveLogic(null,[],{render:renderClause,compare:subjects})
  }
  const overview=text.match(/^what can (.+?) do$/)||text.match(/^what do you know about (.+)$/)
  if(overview){
    const subject=subjectPronouns.test(overview[1])?conversationFocus?.subject:nounTerm(overview[1])
    if(!subject||!entities.includes(subject))return null
    conversationFocus={subject}
    return solveLogic(null,[],{render:renderClause,overview:{subject,actions:text.startsWith('what can ')}})
  }
  const requirement=text.match(/^what (?:would it take|is needed) for (.+?) to (.+)$/)
  if(requirement){
    const goal=parseClause('can '+requirement[1]+' '+requirement[2],{entities},true)
    if(goal&&knownPredicate(goal,entries))return solveLogic(goal,[],{render:renderClause,requirements:true})
  }
  const situation=raw.trim().match(/^(?:in this scenario|here is the situation|let’s say|let's say)[:,]?\s+(.+[.!])\s+([^.!?]+\?)$/i)
  if(situation){
    const context={entities}
    const assumptions=[]
    for(const sentence of situation[1].split(/(?<=[.!])\s+/)){
      const atoms=parseClauses(clauseText(sentence),context)
      if(!atoms||assumptions.length+atoms.length>8)return {kind:'unknown',text:'I couldn’t resolve all the scenario facts. Which people and conditions should I assume?'}
      assumptions.push(...atoms)
    }
    const goal=parseClause(situation[2],context,true)
    if(goal&&knownPredicate(goal,entries))return solveLogic(goal,assumptions,{render:renderClause})
    return {kind:'unknown',text:'I couldn’t connect the scenario question to a known relation.'}
  }
  const change=text.match(/^(?:what if|suppose) (.+)$/)
  if(change&&previousGoal&&!/[,;]|\bthen\b/.test(change[1])){
    const assumptions=parseClauses(change[1],{entities,subject:previousGoal.args[0]})
    if(assumptions?.length&&assumptions.length<=8&&assumptions.every(atom=>atom.args.every(arg=>!arg.startsWith('?'))))
      return solveLogic(previousGoal,assumptions,{render:renderClause})
  }
  const followup=text.match(/^(?:and|what about|how about) (.+)$/)
  if(followup&&previousGoal){
    const subject=nounTerm(followup[1])
    if(entities.includes(subject)){
      previousGoal={...previousGoal,args:[subject,...previousGoal.args.slice(1)]}
      conversationFocus={subject}
      return solveLogic(previousGoal,[],{render:renderClause})
    }
  }
  const scenario=text.match(/^(?:what if|suppose|imagine|if) (.+?)(?:,|;| then)\s*(.+)$/)
  const question=scenario?.[2]||text
  const explanation=question.match(/^why ((?:can|could|does|do|is|are) .+)$/)
  const query=!!scenario||!!explanation||/\?$/.test(raw.trim())||/^(?:can|could|does|do|is|are|who) /.test(text)
  if(query){
    const scenarioContext={entities}
    const assumptions=scenario?parseClauses(scenario[1],scenarioContext):[]
    const atom=parseClause(explanation?.[1]||question,scenarioContext,true)
    if(!atom||!knownPredicate(atom,entries))return null
    if(!assumptions||assumptions.some(atom=>atom.args.some(arg=>arg.startsWith('?')))){
      return {kind:'unknown',text:'I couldn’t resolve the assumptions in that scenario.'}
    }
    if(!scenario&&atom.args[0]!=='?answer'){
      conversationFocus={subject:atom.args[0]}
      previousGoal=atom
    }
    return solveLogic(atom,assumptions,{render:renderClause,explain:!!explanation})
  }

  // Only retain a clause automatically when its relation has already been taught.
  if(/\b(?:maybe|might|probably|apparently|i think|i doubt)\b/.test(text))return null
  const revision=text.match(/^(?:actually|correction)[,: ]+(.+)$/)
  const atoms=parseClauses(revision?.[1]||text,{entities})
  if(!atoms||atoms.some(atom=>!knownPredicate(atom,entries)))return null
  if(learnedLogic.length+atoms.length>256)return {kind:'unknown',text:'Logic memory is full.'}
  if(revision){
    const replaced=new Set(atoms.map(atom=>atomKey(oppositeAtom(atom))))
    learnedLogic=learnedLogic.filter(statement=>{
      const {fact}=readLesson(statement)
      return !fact||!replaced.has(atomKey(fact))
    })
  }
  conversationFocus={subject:atoms.at(-1).args[0]}
  for(const atom of atoms)teachClause(formatAtom(atom),raw)
  return {kind:'teaching',text:(revision?'Updated. ':'I’ll keep that in mind. ')+atoms.map(renderClause).join('. ')+'.',episodes:[raw]}
}

// Use taught temporal relations as precedence constraints, preserving the
// distinction between requirements and choices among independent tasks.
function planConversation(raw){
  const text=clauseText(raw)
  const request=text.match(/^(?:what order should (?:i|we) (?:do|complete) |plan the order of |help me schedule )(.+)$/)
  if(!request)return null
  const tasks=[...new Set(request[1].split(/,\s*(?:and )?|\s+and\s+/).map(task=>cleanEntity(task)))].filter(Boolean)
  if(tasks.length<2||tasks.length>24)return null
  const incoming=new Map(tasks.map(task=>[task,new Set()]))
  const evidence=[]
  for(const fact of activeFacts()){
    if(fact.rel!=='before'||fact.negative||opposing(fact))continue
    if(!incoming.has(fact.subject)||!incoming.has(fact.value))continue
    incoming.get(fact.value).add(fact.subject)
    evidence.push(fact.source)
  }
  if(!evidence.length)return {kind:'unknown',text:'I don’t know the dependencies between these tasks. Which ones must happen before others?'}
  const groups=[],done=new Set()
  while(done.size<tasks.length){
    const ready=tasks.filter(task=>!done.has(task)&&[...incoming.get(task)].every(dependency=>done.has(dependency)))
    if(!ready.length)return {kind:'conflict',text:'The remaining tasks have a dependency cycle: '+tasks.filter(task=>!done.has(task)).join(', ')+'.',episodes:evidence}
    groups.push(ready.join(' or in parallel with '))
    for(const task of ready)done.add(task)
  }
  return {kind:'inference',text:groups.map((group,index)=>(index+1)+'. '+group).join('\n'),episodes:evidence}
}

// Resolve common speech acts against the current exchange before trying the decoder.
function conversationalAct(raw){
  const message=clauseText(raw).replace(/\*$/,'').replace(/[,!]+/g,' ').replace(/\s+/g,' ').trim()
  const last=chat.slice(0,-1).findLast(turn=>turn.role==='organism')
  if(/^(?:ok(?:ay)? )?(?:bye|goodbye|see you(?: later)?|talk later|take care)$/.test(message))return {kind:'conversation',text:'See you.'}
  if(/^(?:(?:hey|hi|hello) )?(?:what'?s up|how'?s it going|how are you)$/.test(message)){
    const subjects=[...new Set(activeFacts().slice(-8).map(fact=>fact.subject).filter(subject=>!subject.startsWith('@')))]
    const topic=conversationFocus?.subject?.replaceAll('-',' ')||subjects.at(-1)
    return {kind:'conversation',text:topic?'I’m here. Want to pick up with '+topic+'?':'Hey. What’s on your mind?'}
  }
  const candidate=message.match(/^do you mean (.+)$/)
  if(candidate){
    const proposed=candidate[1]
    const prior=last?.text&&clauseText(last.text)
    return {kind:'conversation',text:prior===proposed?'Yes, that’s what I meant.':'I can see that reading. My last reply was unclear, so I wouldn’t rely on it.'}
  }
  if(/^(?:i agree|same here|fair enough|exactly|yeah i agree)$/.test(message)){
    return {kind:'conversation',text:last?.kind==='generated'?'I’m glad to clarify what I meant if that reply was unclear.':'Got it.'}
  }
  if(/\b(?:repeat(?:ing)? yourself|same (?:thing|reply|answer) again)\b/.test(message)){
    const replies=chat.slice(0,-1).filter(turn=>turn.role==='organism').slice(-8)
    const repeated=replies.find((turn,index)=>replies.slice(0,index).some(previous=>previous.text===turn.text))
    return {kind:'conversation',text:repeated?'I did repeat a reply. What part should I address next?':'I may have missed your point. What part should I address?'}
  }
  const words=message.match(/[a-z]+/g)||[]
  if(words.length===1&&words[0].length>=12&&/[bcdfghjklmnpqrstvwxyz]{5}/.test(words[0]))
    return {kind:'unknown',text:'I couldn’t make out that message.'}
  return null
}

function groundConversation(text,result){
  if(result.kind!=='conversation'||!result.realize)return result
  const terms=contentWords(tokens(text))
  const relevant=activeFacts().filter(fact=>{
    if(fact.negative||opposing(fact))return false
    const subject=fact.subject.split(/\s+/)
    return subject.length>0&&subject.every(word=>terms.includes(word))
  })
  const evidence=relevant.slice(-3).map(fact=>fact.source?.trim()).filter(Boolean)
  if(evidence.length)return {...result,realize:null,text:'I can connect that to what you told me. '+evidence.join(' · ')+
    (text.trim().endsWith('?')?' I’m still missing enough context to answer the question directly.':''),episodes:evidence}
  const previous=chat.slice(0,-1).findLast(turn=>turn.role==='user'&&turn.text.length>12)
  const short=terms.length<=2
  const topic=conversationFocus?.subject?.replaceAll('-',' ')
  const reply=topic&&short?'Are you still talking about '+topic+'?':
    short&&previous?'Can you say a little more about what you mean?':
    /\?$/.test(text.trim())?'I don’t have enough information to answer that yet. What detail should I work from?':
    'What would you like me to make of that?'
  return {...result,realize:null,text:reply}
}
