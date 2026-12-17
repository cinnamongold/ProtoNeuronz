// Signed predicates retain the distinction between false and unknown.
let learnedLogic = []
const atomKey = (atom, bindings = {}) => JSON.stringify([
  atom.name, atom.negative, ...atom.args.map(arg => arg.startsWith('?') ? bindings[arg] : arg)
])
const oppositeAtom = atom => ({...atom, negative: !atom.negative})
function readAtom(text, variables = false) {
  const match = text.trim().toLowerCase().match(/^(!?)([a-z][\w-]{0,39})\(([^()]*)\)$/)
  if (!match) return null
  const args = match[3].split(',').map(arg => arg.trim())
  if (args.length > 4 || args.some(arg => !/^[?]?[a-z0-9][\w-]{0,39}$/.test(arg) || (!variables && arg.startsWith('?')))) return null
  return {name: match[2], negative: !!match[1], args}
}
function readLesson(text) {
  const parts = text.split(/\s*->\s*/)
  if (parts.length === 1) {
    const fact = readAtom(text)
    return fact && {fact, text}
  }
  if (parts.length !== 2) return null
  const premises = parts[0].split('&').map(part => readAtom(part, true))
  const conclusion = readAtom(parts[1], true)
  if (premises.length > 6 || premises.includes(null) || !conclusion) return null
  const bound = new Set(premises.flatMap(atom => atom.args))
  if (conclusion.args.some(arg => arg.startsWith('?') && !bound.has(arg))) return null
  return {premises, conclusion, text}
}
function restoreLogic(rows) {
  learnedLogic = Array.isArray(rows) ? rows.slice(0, 256).filter(text => typeof text === 'string' && text.length <= 400 && readLesson(text)) : []
}
function solveLogic(goal, assumptions = [], options = {}) {
  const facts = new Map()
  const groups = new Map()
  const rules = []
  const bucket = atom => JSON.stringify([atom.name, atom.negative, atom.args.length])
  const tentative = new Set(assumptions.map(atom => atomKey(atom)))
  function add(atom, evidence, parents = []) {
    const key = atomKey(atom)
    if (facts.has(key)) return false
    const entry = {atom, evidence, parents}
    facts.set(key, entry)
    const group = bucket(atom)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(entry)
    return true
  }
  for (const text of learnedLogic) {
    const lesson = readLesson(text)
    if (!lesson.fact) rules.push(lesson)
    else if (!tentative.has(atomKey(oppositeAtom(lesson.fact)))) add(lesson.fact, text)
  }
  // Reuse simple facts learned in ordinary chat, with their original source.
  for (const fact of activeFacts()) {
    const term = value => value.replace(/\s+/g, '-')
    const atom = readAtom((fact.negative ? '!' : '')+term(fact.rel==='type'?'is':fact.rel)+'('+term(fact.subject)+','+term(fact.value)+')')
    if (atom && !tentative.has(atomKey(oppositeAtom(atom)))) add(atom, fact.source)
  }
  for (const atom of assumptions) add(atom, 'Assume '+formatAtom(atom))
  let budget = 50000
  function join(rule, depth, bindings, parents) {
    if (--budget < 0) return false
    if (depth === rule.premises.length) {
      const atom = {...rule.conclusion, args: rule.conclusion.args.map(arg => arg.startsWith('?') ? bindings[arg] : arg)}
      return add(atom, rule.text, parents)
    }
    const premise = rule.premises[depth]
    // A literal 'works in an office' already supplies the category.
    // Named objects still require an independent membership fact.
    const [variable,category]=premise.args
    if(premise.name==='is'&&!premise.negative&&category&&variable==='?type_'+category.replaceAll('-','_')&&bindings[variable]===category)
      return join(rule,depth+1,bindings,parents)
    let changed = false
    for (const entry of groups.get(bucket(premise)) || []) {
      if (--budget < 0) break
      const next = {...bindings}
      const matches = premise.args.every((arg, index) => {
        const value = entry.atom.args[index]
        if (!arg.startsWith('?')) return arg === value
        if (next[arg] !== undefined) return next[arg] === value
        next[arg] = value
        return true
      })
      if (matches && join(rule, depth+1, next, [...parents, entry])) changed = true
    }
    return changed
  }
  let changed
  do {
    changed = false
    for (const rule of rules) {
      if (budget < 0) break
      if (join(rule, 0, {}, [])) changed = true
    }
  } while (changed && budget >= 0)
  if (budget < 0) return {kind:'unknown', text:'The search reached its limit before checking all rule paths.'}
  const render=options.render||formatAtom
  const disputed=new Map()
  function checkSupport(entry){
    if(disputed.has(entry))return disputed.get(entry)
    const conflict=facts.has(atomKey(oppositeAtom(entry.atom)))||entry.parents.some(checkSupport)
    disputed.set(entry,conflict)
    return conflict
  }
  // Find a distinct eligible person for every task. An augmenting path can
  // move an earlier choice when a later job needs that particular person.
  if(options.jobs){
    const {jobs,people}=options
    const candidates=jobs.map(job=>people.filter(person=>{
      const entry=facts.get(atomKey(job,{'?answer':person}))
      return entry&&!checkSupport(entry)
    }))
    const held=new Map()
    function place(index,seen){
      for(const person of candidates[index]){
        if(seen.has(person))continue
        seen.add(person)
        if(!held.has(person)||place(held.get(person),seen)){
          held.set(person,index)
          return true
        }
      }
      return false
    }
    const episodes=jobs.map((job,i)=>render(job).replace(/^\?answer can /,'')+' — '+(candidates[i].join(', ').replaceAll('-',' ')||'no supported candidate'))
    for(let i=0;i<jobs.length;i++){
      if(!place(i,new Set()))return {kind:'unknown',text:'I can’t cover every task with different people based on the evidence available.\n'+episodes.join('\n'),episodes}
    }
    const lines=[...held].sort((a,b)=>a[1]-b[1]).map(([who,i])=>render({...jobs[i],args:[who,...jobs[i].args.slice(1)]}))
    return {kind:'inference',text:'One workable assignment\n'+lines.join('\n'),episodes}
  }
  if(options.compare){
    const [left,right]=options.compare
    const properties=subject=>new Map([...facts.values()].filter(entry=>
      entry.atom.args[0]===subject&&!checkSupport(entry)
    ).map(({atom})=>[JSON.stringify([atom.name,atom.negative,...atom.args.slice(1)]),atom]))
    const a=properties(left),b=properties(right)
    if(!a.size||!b.size)return {kind:'unknown',text:'I need evidence about both subjects to compare them.'}
    const common=[...a].filter(([key])=>b.has(key)).map(([,atom])=>render({...atom,args:['both',...atom.args.slice(1)]}))
    const difference=(source,other)=>[...source].filter(([key])=>!other.has(key)).map(([,atom])=>render(atom))
    const sections=[['Shared evidence',common],['Evidence about '+left.replaceAll('-',' '),difference(a,b)],
      ['Evidence about '+right.replaceAll('-',' '),difference(b,a)]]
    const lines=sections.filter(([,items])=>items.length).map(([label,items])=>label+' · '+items.slice(0,6).join('. '))
    return {kind:'inference',text:lines.join('\n'),episodes:lines}
  }
  if(options.overview){
    const entries=[...facts.values()].filter(entry=>entry.atom.args[0]===options.overview.subject&&
      (!options.overview.actions||entry.atom.name.startsWith('can_')))
    const first=entries.slice(-8)
    if(!first.length)return {kind:'unknown',text:'I don’t have enough learned evidence about that subject.'}
    const lines=first.map(entry=>render(entry.atom)+(checkSupport(entry)?' (disputed)':''))
    return {kind:'inference',text:lines.join('. ')+'.',episodes:lines}
  }
  const variable=goal.args.indexOf('?answer')
  if(variable>=0){
    const conditions=options.conditions||[goal]
    const matches=[]
    for(const entry of groups.get(bucket(goal))||[]){
      const value=entry.atom.args[variable]
      const evidence=conditions.map(condition=>facts.get(atomKey(condition,{'?answer':value})))
      if(evidence.every(Boolean))matches.push({value,evidence,conflict:evidence.some(checkSupport)})
    }
    if(!matches.length)return {kind:'unknown',text:'I don’t have evidence for a match.'}
    const uncontested=matches.filter(row=>!row.conflict)
    const names=uncontested.slice(0,16).map(row=>row.value.replaceAll('-',' '))
    const count=matches.length-uncontested.length
    const lines=matches.slice(0,12).map(row=>row.evidence.map(entry=>render(entry.atom)).join(' and ')+(row.conflict?' (disputed)':''))
    const summary=names.join(', ')+(uncontested.length>16?', and '+(uncontested.length-16)+' more':'')
    const warning=count?count+(count===1?' candidate has':' candidates have')+' conflicting evidence.':''
    return {kind:count?'conflict':'inference',text:[summary&&summary+'.',warning,conditions.length>1&&lines.join('\n')].filter(Boolean).join('\n'),episodes:lines}
  }
  const yes = facts.get(atomKey(goal))
  const no = facts.get(atomKey(oppositeAtom(goal)))
  const steps = []
  const visited = new Set()
  let contested = false
  function explain(entry) {
    if (!entry || visited.has(entry)) return
    visited.add(entry)
    if (facts.has(atomKey(oppositeAtom(entry.atom)))) contested = true
    for (const parent of entry.parents) explain(parent)
    steps.push(options.render ? render(entry.atom)+(entry.parents.length?' (from '+entry.parents.map(parent=>render(parent.atom)).join(' and ')+')':'') :
      entry.parents.length ? formatAtom(entry.atom)+' follows from '+entry.evidence : entry.evidence)
  }
  explain(yes)
  explain(no)
  if(options.requirements&&!yes){
    let routeBudget=5000
    // Work backward from a grounded goal. Each route retains its own variable
    // bindings and reports unresolved shared references instead of guessing.
    function routes(atom, seen, depth){
      const key=atomKey(atom), entry=facts.get(key)
      if(entry&&!facts.has(atomKey(oppositeAtom(atom))))return [[]]
      if(seen.has(key)||depth>=5||--routeBudget<0)return [[render(atom)]]
      const next=new Set([...seen,key]), candidates=[]
      for(const rule of rules){
        if(--routeBudget<0)break
        if(bucket(rule.conclusion)!==bucket(atom))continue
        const bindings={}
        const compatible=rule.conclusion.args.every((arg,index)=>{
          const value=atom.args[index]
          if(!arg.startsWith('?'))return arg===value
          if(Object.hasOwn(bindings,arg))return bindings[arg]===value
          bindings[arg]=value
          return true
        })
        if(!compatible)continue
        const missing=[]
        for(const premise of rule.premises){
          const bound={...premise,args:premise.args.map(arg=>bindings[arg]||arg)}
          const condition=bound.args.some(arg=>arg.startsWith('?'))?
            render(bound).replace(/\?([a-z0-9_]+)/g,'a matching $1') :
            routes(bound,next,depth+1)[0].join(' and ')
          if(condition)missing.push(condition)
        }
        candidates.push([...new Set(missing)])
        if(candidates.length>=8)break
      }
      return candidates.length?candidates.sort((a,b)=>a.length-b.length):[[render(atom)]]
    }
    const paths=routes(goal,new Set(),0).slice(0,3)
    if(routeBudget<0)return {kind:'unknown',text:'The search reached its limit before checking all possible requirements.'}
    const lines=paths.map(path=>path.join(' and ')).filter(Boolean)
    if(lines.length&&!(lines.length===1&&lines[0]===render(goal))){
      return {kind:'inference',text:'The rules still call for '+lines.join(', or ')+'.',episodes:lines}
    }
  }
  if (!yes && !no) return {kind:'unknown', text:'I can’t establish either side from the facts and rules I have.'}
  const answer = contested ? 'Conflicting evidence affects this conclusion.' :
    'The '+(assumptions.length ? 'scenario' : 'learned evidence')+' supports '+render((yes || no).atom)+'.'
  const evidence = steps.slice(-12)
  return {kind:contested?'conflict':'inference', text:answer+(options.render&&!options.explain&&!contested?'':'\n'+evidence.join('\n')), episodes:evidence}
}
function formatAtom(atom) {
  return (atom.negative ? '!' : '')+atom.name+'('+atom.args.join(', ')+')'
}
function reasonTurn(text) {
  const lesson = text.match(/^(learn|forget) logic:\s*(.+)$/i)
  if (lesson) {
    const statement = lesson[2].trim()
    if (statement.length > 400 || !readLesson(statement)) return {kind:'unknown', text:'Use a fact such as owns(ana, key) or a rule such as owns(?p, key) & assigned(?p, lab) -> allowed(?p, lab). Prefix a predicate with ! to assert its opposite.'}
    const existing = learnedLogic.findIndex(row=>row.toLowerCase().replace(/\s+/g,'')===statement.toLowerCase().replace(/\s+/g,''))
    if (lesson[1].toLowerCase() === 'forget') {
      if (existing >= 0) learnedLogic.splice(existing,1)
      return {kind:'teaching', text:existing >= 0?'Removed the fact or rule.':'I couldn’t find that fact or rule.'}
    }
    if (existing >= 0) return {kind:'teaching', text:'I already have that fact or rule.'}
    if (learnedLogic.length >= 256) return {kind:'unknown', text:'Logic storage is full. Remove a fact or rule before adding another.'}
    learnedLogic.push(statement)
    return {kind:'teaching', text:'Learned '+statement, episodes:[statement]}
  }
  const query = text.match(/^(?:prove|check logic):\s*(.+)$/i)
  const scenario = text.match(/^suppose:\s*(.+?)\s*=>\s*(.+)$/i)
  if (!query && !scenario) return null
  const goal = readAtom((scenario?.[2] || query[1]).replace(/\?$/, ''))
  const assumptions = scenario ? scenario[1].split('&').map(part=>readAtom(part)) : []
  if (!goal || assumptions.includes(null) || assumptions.length > 8) return {kind:'unknown', text:'Use prove: fact(a, b) or suppose: fact(a, b) => result(a).'}
  return solveLogic(goal, assumptions)
}
