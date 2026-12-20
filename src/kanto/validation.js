import {milestonesValid} from './milestones.js'
import {discoveriesValid} from './discoveries.js'
import {storeTMs} from './care.js'
import {landmarks as lands} from './atlas.js'
import {guilds,choices,catalogByKey,storyline,requests,complete,passes} from '../story.js'
import {teachers} from '../traversal.js'
import {puzzles,travelPlan} from './travel.js'
import {gyms,worldOpen,rocketLeads,honor,notoriety,pendingChoice} from './progress.js'
import {leagueKit} from './league.js'
import {guardians,guardianProgress} from '../collection.js'

const sameSet=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&a.every(value=>b.includes(value))
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>b[i]===v)
// A valid journey can take any of the seven Gym routes and either path
// through Mt. Moon. Only compare order *within* a history. The two lists
// do not tell us when a request took place relative to a main mission.
function historyValid(c,cleared){
 const settled=new Set()
 let reports=0,badges=0,pending=false
 for(const q of cleared){
  if(!c.visited.includes(q.place)||q.requires.some(k=>!settled.has(k)))return false
  if(q.min>badges||q.evidence>reports||(!q.tutorial||q.side)&&!settled.has('relay'))return false
  if(q.post&&!c.ending||q.notoriety>notoriety(c)||q.honor&&!honor(c,q.honor))return false
  if(q.gymId!=null){
   if(c.badges[badges]!==q.gymId||c.tms[badges]!==gyms[q.gymId].tm)return false
   badges++
  }
  if(rocketLeads.includes(q.key))reports++
  // Saving on the reward screen is supported. A missing decision from
  // an earlier stop must not reopen the prize picker on a later visit.
  if(q.pick&&!c.picks[q.key]||!q.side&&choices[q.n]&&!c.flags[q.n]){
   if(pending||q.place!==c.place||q.n!==(q.side?c.side:c.done).at(-1))return false
   pending=true
  }
  settled.add(q.key)
 }
 const moon=catalogByKey.fossils.n,raid=c.done.indexOf(catalogByKey.raid.n)
 const delayed=!!c.flags[moon]&&raid>=0&&raid<c.done.indexOf(moon)
 return c.lateMoon===(delayed?true:undefined)&&c.badges.length===badges&&c.tms.length===badges
}
export function journeyValid(c,{has,list,num,unique,plain,traits,bag}){
 const place=k=>has(lands,k)
 if(!place(c.place)||lands[c.place].region!==c.region||!place(c.lastCenter)||!lands[c.lastCenter].center)return false
 if(!list(c.visited,place,1,landsCount)||!unique(c.visited)||!['pallet',c.place,c.lastCenter].every(k=>c.visited.includes(k)))return false
 if((c.visited.includes('victory')||c.visited.includes('r23'))&&c.badges.length<8||c.visited.includes('indigo')&&!complete(c,'summit')||c.visited.includes('cave')&&!c.ending)return false
 if(!c.visits.includes(c.region)||c.entrance!==undefined&&(!c.visited.includes(c.entrance)||!lands[c.place].cave))return false
 if(!list(c.opened,k=>has(puzzles,k)&&c.techniques.includes(puzzles[k].gate),0,4)||!unique(c.opened))return false
 if(!list(c.skipped,i=>num(i,0,3)&&c.done.includes(i),0,4)||!unique(c.skipped))return false
 if(c.puzzle!==undefined){
  const p=c.puzzle
  if(!plain(p)||!has(puzzles,p.id)||typeof p.lit!=='boolean'||!num(p.step,0,2)||!num(p.rock,-1,24))return false
  const def=puzzles[p.id]
  const plan=travelPlan(c,p.id)
  if(plan.puzzle!==def.gate||plan.to!==p.id||c.destination!==undefined&&travelPlan(c,c.destination).to!==p.id)return false
  if(def.rock!=null){
   if(p.lit||p.step||!'.@B'.includes(def.rows.join('')[p.rock]||'#'))return false
  }else if(p.rock!==-1||def.gate==='cut'&&(p.lit||p.step>1)||def.gate==='flash'&&!p.lit&&p.step)return false
 }
 if(c.storeTMs!==undefined&&(!c.visited.includes('celadon')||!list(c.storeTMs,k=>storeTMs.includes(k),1,storeTMs.length)||!unique(c.storeTMs)))return false
 if(!num(c.heat)||!plain(c.picks)||!list(c.tms,k=>gyms.some(g=>g.tm===k))||!unique(c.tms))return false
 if(!list(c.techniques,k=>has(passes,k),0,7)||!unique(c.techniques)||!list(c.keyItems,k=>typeof k==='string',0,16)||!unique(c.keyItems))return false
 if(!plain(c.flags)||!Object.entries(c.flags).every(([n,k])=>has(choices,n)&&has(guilds,k)&&c.done.includes(+n)))return false
 if(c.commitment!==c.flags[catalogByKey.takeover.n]||c.ending!==undefined&&(!has(guilds,c.ending)||c.ending!==c.commitment||!complete(c,'summit')||!c.hall))return false
 if(!plain(c.bond)||Object.keys(c.bond).length!==3||!Object.keys(guilds).every(k=>num(c.bond[k],0,k===c.commitment?40:39)))return false
 if(!Object.entries(c.picks).every(([key,id])=>has(catalogByKey,key)&&complete(c,key)&&catalogByKey[key].pick?.includes(id)&&c.caught.includes(id)))return false
 if(c.destination!==undefined&&!place(c.destination))return false
 if([c.grassPick,c.meadowPick].some(id=>id!=null&&![19,69].includes(id))||c.focus!==undefined&&!has(catalogByKey,c.focus))return false
 if(c.cityStep!==undefined&&!num(c.cityStep,0,5))return false
 if(c.labDay!==undefined&&!num(c.labDay,1,c.day)||c.fujiDay!==undefined&&!num(c.fujiDay,1,c.day))return false
 if(!milestonesValid(c,{list,num,unique}))return false
 if(!discoveriesValid(c,{list,unique,plain,num}))return false
 if(c.familyStudy!==undefined&&(!c.ending||!complete(c,'eevee3')||!list(c.familyStudy,k=>place(k)&&lands[k].habitat&&c.visited.includes(k),0,2)||!unique(c.familyStudy)))return false
 if(c.leagueRematches!==undefined&&!num(c.leagueRematches)||!num(c.tower,0,12))return false
 const cleared=[...c.done.map(n=>storyline[n]),...c.side.map(n=>requests[n])]
 if(!historyValid(c,cleared))return false
 if(!sameSet(c.techniques,Object.keys(teachers).filter(k=>complete(c,teachers[k])))||!sameSet(c.keyItems,cleared.map(q=>q.keyItem).filter(Boolean)))return false
 if(c.heat!==cleared.reduce((n,q)=>n+(q.rocket||0),0))return false
 if(!worldOpen(c)&&c.place!==['pallet','r1','meadow','meadow'][c.done.length])return false
 if(c.box.some(m=>!c.caught.includes(m.id))||!c.caught.every(id=>c.seen.includes(id)))return false
 if(guardians.some(id=>c.caught.includes(id)!==(guardianProgress(c,id).wins===2)))return false
 if(c.league!==undefined){
  const r=c.league
  if(!plain(r)||c.place!=='indigo'||!complete(c,'summit')||r.rematch!==!!c.ending||!num(r.n,0,4)||!bag(r.pack)||pendingChoice(c))return false
  if(!sameSet(Object.keys(r.pack),Object.keys(leagueKit))||Object.entries(r.pack).some(([k,n])=>n>leagueKit[k]))return false
  if(!list(r.squad,traits,c.order.length,c.order.length)||!r.squad.some(m=>m.condition!==0))return false
  if(!Array.isArray(r.order)||!sameSet(r.order,c.order))return false
  if(r.squad.some((m,i)=>{
   const base=c.box[r.order[i]]
   return base.id!==m.id||base.level!==m.level||!same(base.iv,m.iv)||!same(base.moves,m.moves)||!same(base.skills,m.skills)||m.held&&m.held!==base.held
  }))return false
 }
 return true
}
const landsCount=Object.keys(lands).length
