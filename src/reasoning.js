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
function solveLogic(goal, assumptions = []) {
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
    const atom = readAtom((fact.negative ? '!' : '')+term(fact.rel)+'('+term(fact.subject)+','+term(fact.value)+')')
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
    steps.push(entry.parents.length ? formatAtom(entry.atom)+' follows from '+entry.evidence : entry.evidence)
  }
  explain(yes)
  explain(no)
  if (!yes && !no) return {kind:'unknown', text:'I can’t establish either side from the facts and rules I have.'}
  const answer = contested ? 'Conflicting evidence affects this conclusion.' :
    'The '+(assumptions.length ? 'scenario' : 'learned evidence')+' supports '+formatAtom((yes || no).atom)+'.'
  const evidence = steps.slice(-12)
  return {kind:contested?'conflict':'inference', text:answer+'\n'+evidence.join('\n'), episodes:evidence}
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
