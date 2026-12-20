// Independent main-journey reachability model. Collapse equivalent histories
// by the objectives they have opened. This tests gates and navigation, not
// battle strength. campaign-recovery.mjs exercises real transitions separately.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {viridian} from './kanto-path.mjs'
import {catalogByKey,storyline} from '../src/story.js'
import {mapPriority} from '../src/kanto/world-ui.js'
import {goalOptions,investigation,leagueNext,unmet} from '../src/kanto/progress.js'
import {adviceFor} from '../src/kanto/advice.js'
import {trailTo} from '../src/kanto/travel.js'
import {canTraverse} from '../src/traversal.js'

const sample=process.argv.includes('--sample'),tiers=3**7
const leads=['fossils','bridge','harbor']
const caseFile=['west','riverside','ship',...leads,'raid','scope','fuji','farewell','lift','employees','signal','takeover']
const optional=new Set(['warden','beacon','post','tunnel','network','flute','notebook'])
const required=storyline.filter(q=>!q.tutorial&&!optional.has(q.key))
assert.equal(required.length,33)
const needed=new Set(required.map(q=>q.key))
const gyms=Array.from({length:7},(_,n)=>n)
// Encode what the player is promised, without reading the implementation's
// requires lists. Any two reports reveal the Hideout. All three are needed
// to take the Silph lift. The west rival can be fought before or after Fuji.
function nextCase(done){
 const found=leads.filter(k=>done.has(k)).length
 const open=k=>({
  riverside:done.has('west'), ship:done.has('riverside'),
  raid:found>=2,scope:done.has('raid'),fuji:done.has('scope'),
  farewell:done.has('ship')&&done.has('fuji'),
  lift:done.has('farewell')&&found===3,employees:done.has('lift'),
  signal:done.has('employees'),takeover:done.has('signal')
 })[k]??true
 return caseFile.filter(k=>!done.has(k)&&open(k))
}
const cases=new Map([['',new Set()]])
for(const done of cases.values()){
 for(const next of nextCase(done)){
  const entry=new Set([...done,next]),label=[...entry].sort().join(',')
  if(!cases.has(label))cases.set(label,entry)
 }
}
assert.ok(cases.size>50)
const stats={gyms:0,cases:cases.size,states:0,legalChoices:0,checkedLocks:0,league:0,paths:0,topActions:{},checksByBadge:Array(9).fill(0)}
const who=['Research','League','Rescue']
const checked=new Set()
for(const id of [1,2,3,4,5,6,7,8,9,25,26])assert.ok(canTraverse({id},'strength'),'A starter evolution lost Strength')
const starters=[1,4,7,25].map(s=>viridian(s))
const routeCache=new Map()
function verifyRoute(c,q){
 const key=[q.place,c.badges.length===8,c.techniques.join('.'),c.opened.includes('victory'),c.done.includes(catalogByKey.summit.n)].join('/')
 if(!routeCache.has(key)){
  const path=trailTo(c,q.place)
  assert.ok(!path.blocked,'No path to '+q.key+' · '+path.blocked)
  routeCache.set(key,path.steps.length)
 }
 stats.paths++
}
function check(c,open,lit,reached){
 stats.states++
 stats.checksByBadge[c.badges.length]++
 assert.ok(open.length||reached,'No route remains at '+c.done.join(','))
 const expected=new Set(open)
 for(const q of required){
  const lock=unmet(c,q)
  if((lock==='')!==expected.has(q.key))assert.fail(q.key+' '+lock+' · Expected '+open.join(' ')+' after '+c.done.join(','))
  if(!lock){stats.legalChoices++;verifyRoute(c,q);checked.add(q.key)}
  else stats.checkedLocks++
 }
 assert.equal(leagueNext(c),reached)
 const goal=mapPriority(c)
 if(reached){
  stats.league++
  assert.equal(goal.action,'locate:indigo')
  assert.equal(adviceFor(c).place,'indigo')
  verifyRoute(c,{key:'league',place:'indigo'})
  return
 }
 const choice=goalOptions(c)[0]
 assert.ok(choice&&expected.has(choice.key),'Off-path priority '+choice?.key+' after '+c.done.join(','))
 // The Earth Badge pins a route to Strength, the Hiker, then the rival.
 // It should never skip an unmet step in favour of Indigo Plateau.
 const route=c.badges.length===8
 if(route){
  const key=!c.techniques.includes('strength')?'boulder':!c.done.includes(catalogByKey.gate.n)?'gate':'summit'
  assert.equal(choice.key,key)
  assert.equal(goal.path,true)
  assert.equal(goal.tag,choice.title)
 }
 const target=choice.place===c.place?'mission:'+choice.key:(route?'pin:':'locate:')+choice.place
 if(goal.action==='gyms')assert.ok(c.badges.length<7&&/^(gym|coach)/.test(choice.key))
 else assert.equal(goal.action,target)
 const count=stats.topActions[choice.key]??0
 stats.topActions[choice.key]=count+1
 // Check the text source independently in every case state and on every
 // distinct priority. Many equivalent masks lead to the same suggestion.
 if(!count||lit||stats.states%71===0){
  const oak=adviceFor(c)
  assert.equal(oak.q?.key,choice.key)
  if(choice.key==='gate'){
   assert.match(oak.text,/Show all eight Badges on Route 23\. Challenge the Hiker on Victory Road\./)
   assert.equal(goal.tag,'The climb to Indigo')
  }else assert.ok(oak.text.includes(choice.title))
 }
 if(lit&&!c.commitment){
  const report=investigation(c)
  assert.ok([...report.next,...report.missing].some(q=>q.key===choice.key),'Jenny disagrees with the active goal')
 }
}
for(let mask=0;mask<tiers;mask++){
 if(sample&&mask%200&&mask!==tiers-1&&mask!==1093)continue
 const base=starters[mask%starters.length],badgeIds=[],done=[],open=[]
 for(const i of gyms){
  const state=Math.floor(mask/3**i)%3
  if(state===2)badgeIds.push(i)
  if(state)done.push(catalogByKey['coach'+i].n)
  if(state===2)done.push(catalogByKey['gym'+i].n)
  else open.push((state?'gym':'coach')+i)
 }
 stats.gyms++
 for(const steps of cases.values()){
  const g=who[(mask+steps.size)%3],next=nextCase(steps)
  const flags=steps.has('fossils')?{[catalogByKey.fossils.n]:who[mask%3]}:{}
  if(steps.has('takeover'))flags[catalogByKey.takeover.n]=g
  const last=steps.has('takeover')&&badgeIds.length===7
  for(const strength of [false,true]){
   const techniques=[...(strength?['strength']:[]),...(steps.has('ship')?['cut']:[])]
   const endings=['coach7','gym7','gate','summit']
   for(let n=0;n<=(last?(strength?4:2):0);n++){
    const quests=[...steps,...(strength?['boulder']:[]),...endings.slice(0,n)]
    const c={...base,done:base.done.concat(done,quests.map(k=>catalogByKey[k].n)),badges:n>=2?[...badgeIds,7]:badgeIds,
     techniques,flags,commitment:steps.has('takeover')?g:undefined}
    // A gate victory can only be earned after opening the passage.
    if(n>=3){
     c.opened=['victory']
     c.visited=base.visited.concat('r22','r23','victory')
    }
    const moves=[...open,...next,...(!strength?['boulder']:[])]
    if(last&&n<4&&(n<2||strength))moves.push(endings[n])
    check(c,moves,c.badges.length===7,n===4)
   }
  }
 }
 if(mask%300===0)console.log('Verified',mask+1,'of',tiers,'Gym progress combinations ·',stats.states,'states')
}
assert.equal(stats.league,1)
assert.deepEqual(checked,needed)
assert.equal(stats.states*required.length,stats.legalChoices+stats.checkedLocks)
if(!sample){
 assert.equal(stats.gyms,tiers)
 assert.equal(stats.states,tiers*cases.size*2+6)
 mkdirSync('.work/kanto/beta',{recursive:true})
 writeFileSync('.work/kanto/beta/paths.json',JSON.stringify(stats,null,2))
}
console.log(sample?'Path sample':'Every progress combination',JSON.stringify(stats))
