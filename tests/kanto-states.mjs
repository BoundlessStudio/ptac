// Visit each mission under real gates. These synthetic checkpoints are for
// isolated combat experiments only. The campaign suite plays through instead.
import assert from 'node:assert/strict'
import {clear,clearBattle,visit,fresh,verify} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {travelPlan} from '../src/kanto/travel.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {unmet,missionAt,leagueEncounter} from '../src/kanto/progress.js'
import {contextOf,requests,storyline,catalogByKey} from '../src/story.js'

export const variants=['Research','Rescue','League']
const banks=new Map()
function index(group){
 const c=fresh(1,483),cases=new Map()
 const opts={check:false,group,path:group}
 function remember(key){
  const q=catalogByKey[key]
  if(!q.tutorial||q.side)visit(c,q.place)
  assert.equal(unmet(c,q),'',key+' · '+unmet(c,q))
  assert.ok(!cases.has(key))
  cases.set(key,structuredClone(c))
  clear(c,key,opts)
 }
 for(const key of ['duel','catch','catch2','relay'])remember(key)
 c.cityStep=5
 withParty(c,[1,25,7,16,19,63])
 for(const [i,chapter] of [
  ['west','beacon','tunnel'],['fossils','bridge','riverside'],['ship','harbor','post'],['raid','scope','network'],
  ['fuji','farewell','flute','warden','boulder'],['lift','employees','signal','notebook'],['takeover'],['gate','summit']
 ].entries())for(const k of ['coach'+i,'gym'+i,...chapter])remember(k)
 visit(c,'indigo')
 assert.ok(enterLeague(c))
 for(let i=0;i<5;i++){
  cases.set('league'+i,structuredClone(c))
  clearBattle(c,leagueContext(c),opts)
 }
 while(c.side.length<requests.length){
  const q=requests.find(q=>!unmet(c,q)&&(q.place===c.place||!travelPlan(c,q.place).blocked))
  assert.ok(q,'unreachable requests')
  remember(q.key)
 }
 assert.equal(cases.size,storyline.length+requests.length+5)
 return cases
}
export function exercise(q,{seed=483,group=variants[0],levels,team,boost=1}={}){
 if(!banks.has(group))banks.set(group,index(group))
 const c=structuredClone(banks.get(group).get(q.key))
 const ctx=q.league!=null?leagueContext(c):contextOf(q)
 const level=q.league!=null?leagueEncounter(c).level:missionAt(c,q).level
 c.seed=seed>>>0
 if(q.league==null&&(!q.tutorial||q.side)){
  const defaults=[[25,4,7,1,16,133],[26,5,8,2,17,134],[26,6,9,3,18,134]]
  withParty(c,team||(levels||defaults)[level<9?0:level<18?1:2],Math.min(55,level+boost))
 }
 verify(c)
 return {c,ctx,level}
}
