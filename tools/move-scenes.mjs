// A demonstration uses the real move, one of its learners, a legal target,
// and the ordinary four-partner WebGL renderer. No combat save is modified.
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {ids,species} from '../src/roster.js'
import {battle,area,validTarget,act,wait,effectiveness,switchingMove} from '../src/combat.js'
import {choreography} from '../src/skill-style.js'

const fields={
 Water:[5,20,41,8,26],Fire:[46,23,24],Electric:[42,37,0],Grass:[43,3,4],
 Bug:[3,2,15],Flying:[33,31,30],Rock:[40,12,14],Ground:[13,47,10],
 Ghost:[18,17,38],Dark:[36,18],Dragon:[34,39,32],Steel:[37,10,6],
 Psychic:[45,38,37],Ice:[27,29,28],Normal:[0,1,2,8],Fairy:[4,9,12],
 Fighting:[35,47,14],Poison:[44,22,16]
}
const stars={
 'Thunderbolt':25,'Thunder':145,'Flamethrower':6,'Vine Whip':1,'Solar Beam':3,
 'Rock Slide':95,'Surf':131,'Hydro Pump':9,'Splash':129,'Transform':132,
 'Shadow Ball':94,'Psychic':150,'Ferry':131,'Blizzard':144,'Hyper Beam':149,
 'Earthquake':112,'Ice Beam':87,'Water Gun':7,'Dragon Rush':149,'Tackle':19,'Fly':18
}
const favorites={Thunderbolt:0,Flamethrower:46,'Hydro Pump':41,'Vine Whip':3,Surf:25,'Hyper Beam':34,'Rock Slide':40,'Shadow Ball':18,Transform:1}
const open=t=>t&&t.kind!=='void'&&!t.prop&&t.kind!=='lava'
const stagePartner=[133,35,19,54,25,1,7,4,27,39]
const stageFoe=[20,26,55,126,8,5,117,42,61,28,85,66,30,44,84,104,38,64,2,24]
function arrange(b,m){
 const active=b.units.filter(u=>!u.reserve)
 const [u,p,v,w]=active
 const empty=m.target==='empty',ally=m.target==='ally'&&m.r>0
 const spots=[]
 const tile=(x,z)=>x>=0&&x<b.w?b.tiles[z*b.w+x]:null
 const max=Math.min(4,m.r||2)
 for(let d=max;d>=1;d--)for(let x=1;x<b.w-d-1;x++)for(let z=1;z<b.h-1;z++){
  const a=tile(x,z),t=tile(x+d,z)
  if(!open(a)||!open(t))continue
  const back=[...m.effect==='ferry'?[]:[tile(x-1,z-2),tile(x-1,z-1)],tile(x,z-1)].find(open)
  const far=[tile(x+d+1,z-2),tile(x+d,z-2),tile(x+d,z-1)].find(open),beyond=tile(x+d+1,z)
  if(!open(back)||!open(far)||!open(beyond))continue
  const source=ally?t:back,foe=ally||empty?beyond:t
  ;[u.i,p.i,v.i,w.i]=[a.i,source.i,foe.i,far.i]
  const aim=m.r?t:a
  if(!validTarget(b,u,m,aim))continue
  const penalty=q=>q.prop?5:q.kind==='void'?3:q.h>Math.max(a.h,t.h)+1?2:0
  const obstruction=b.tiles.filter(q=>q.z>z&&q.z<=z+2&&q.x>=x&&q.x<=x+d+1).reduce((s,q)=>s+penalty(q),0)
  let score=Math.abs(x+d/2-(b.w-1)*.5)+Math.abs(z-(b.h-1)*.5-.3)*2
  score+=Math.abs(a.h-t.h)*2+obstruction*2+(max-d)*5
  if(a.kind==='water'&&!['Water','Flying','Ice'].includes(m.type))score+=2
  if(m.name==='Thunderbolt'&&t.kind==='water')score-=4
  if(m.name==='Surf'&&a.kind==='water')score-=4
  spots.push({score,places:[a.i,source.i,foe.i,far.i],aim})
 }
 if(!spots.length)return
 const {places,aim}=spots.sort((a,b)=>a.score-b.score)[0]
 active.forEach((unit,j)=>{unit.i=places[j];unit.dir=j===0||j===1&&!ally?0:2})
 return aim
}

export function moveScene(name){
 const m=moves[name],i=Object.keys(moves).indexOf(name)
 assert.ok(m&&i>=0)
 const learners=ids.filter(k=>species[k].learn.includes(name))
 const aligned=learners.filter(k=>species[k].types.includes(m.type))
 const choices=aligned.length?aligned:learners
 const id=learners.includes(stars[name])?stars[name]:choices[(i*23+7)%choices.length]
 const level=Math.max(50,species[id].levels[species[id].learn.indexOf(name)])
 const mate=stagePartner[(i+2)%stagePartner.length]
 const partner=id===mate?133===id?35:133:mate
 const above=stageFoe.filter(k=>k!==id&&k!==partner&&effectiveness(m,species[k])>0)
 const enemy=[above[i%above.length],above[(i+3)%above.length]]
 const locations=fields[m.type]||[0]
 for(const map of new Set([favorites[name]??locations[i%locations.length],...locations,0,1])){
  const changesPartner=switchingMove(m)
  const reserve=stagePartner.find(k=>![id,partner,...enemy].includes(k))
  const team=changesPartner?[id,partner,reserve]:[id,partner]
  const b=battle({map,team,enemy,fieldLimit:2,level,manual:true,wild:false,weather:'Clear'})
  const [u,p]=b.units
  b.cur=u.uid
  if(m.effect==='baton')u.stages={attack:2}
  if(m.effect==='haze')p.stages={defense:-2}
  if(m.effect==='haze'||m.effect==='smog')b.units[2].stages={attack:2}
  u.moves=[name,...u.moves.filter(s=>s!==name)].slice(0,4)
  b.night=[17,18,36].includes(map)
  if(m.target==='ally'){u.hp=Math.ceil(u.max*.73);p.hp=Math.ceil(p.max*.6)}
  const t=arrange(b,m)
  if(!t)continue
  assert.ok(validTarget(b,u,m,t))
  const ev={type:'cast',name,element:m.type,uid:u.uid,i:u.i,to:t.i,cells:area(b,u,m,t).map(v=>v.i)}
  const resolved=structuredClone(b)
  resolved.events=[]
  assert.ok(act(resolved,m,t.i),name)
  for(let turn=0;turn<20&&!resolved.events.some(e=>e.type==='cast');turn++){
   assert.ok(wait(resolved),name+' failed to advance the queue')
  }
  const start=resolved.events.findIndex(e=>e.type==='cast'&&e.name===name)
  assert.ok(start>=0,name+' never launched')
  const events=resolved.events.splice(start)
  if(changesPartner){
   assert.ok(resolved.units[0].reserve&&!resolved.units[2].reserve,name+' should bring a partner in')
   if(m.effect==='baton')assert.ok(resolved.units[2].stages.attack===2)
  }
  assert.equal(events[0].to,ev.to)
  assert.equal(events[0].uid,u.uid)
  resolved.events=[]
  return {n:i+1,b,ev:events[0],events,resolved,s:choreography(events[0]),who:species[id].name,id}
 }
 throw Error('No clear target for '+name)
}
