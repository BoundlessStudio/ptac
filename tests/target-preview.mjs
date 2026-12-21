// Resolve each offered attack with no actions between launch and impact.
// No preview may spend energy, move a partner, draw a catch roll or edit a save.
import assert from 'node:assert/strict'
import {battle,act,active,unit,ballChoices,affected,validTarget} from '../src/combat.js'
import {compareOpponent} from '../src/opponent.js'
import {ids} from '../src/roster.js'
import {template} from '../src/workshop.js'
import {skies,balls} from '../src/rules.js'
import {at} from '../src/boards.js'

const totals={battles:0,moves:0,resolved:0,walk:0,other:0,blocked:0,delayed:0,indirect:0,catch:0,immune:0}
const species=new Set(),opponents=new Set()
// The comparison panel mixes timed conditions and persistent stages in
// its list of badges. Reconstruct both from the resolved recipient.
const tokens={
 attack:['attackDown','attackUp'],defense:['defenseDown','defenseUp'],
 spAttack:['spAttackDown','spAttackUp'],spDefense:['spDefenseDown','spDefenseUp'],
 speed:['slow','haste']
}
function checkEffects(before,after,hit,stamp){
 const added=Object.keys(after.status).filter(k=>after.status[k]>(before.status[k]||0))
 const removed=Object.keys(before.status).filter(k=>!after.status[k])
 const stats=[]
 for(const [key,pair] of Object.entries(tokens)){
  for(const id of pair)assert.ok(!Object.hasOwn(after.status,id),stamp+' timed '+id)
  const prior=before.stages?.[key]||0,stage=after.stages?.[key]||0
  if(prior===stage||!after.hp)continue
  const token=stage?pair[Number(stage>0)]:undefined
  stats.push({key,prior,stage,token})
  if(prior&&Math.sign(prior)!==Math.sign(stage))removed.push(pair[Number(prior>0)])
  if(stage&&(stage-prior)*Math.sign(stage)>0)added.push(token)
 }
 assert.deepEqual((hit.stats||[]).map(({key,prior,stage,token})=>({key,prior,stage,token})),stats,stamp+' stages')
 assert.deepEqual([...hit.added].sort(),added.sort(),stamp+' applied effects')
 assert.deepEqual([...hit.removed].sort(),removed.sort(),stamp+' cleared effects')
}
for(const [i,id] of ids.entries())for(const [j,weather] of skies.entries()){
 const foe=ids[(i*17+j*31)%ids.length]
 const map=template(-1).map
 map.starts=[[48,11],[50,39]]
 const b=battle({team:[id,113],enemy:[foe,7],map,wild:true,level:21,weather,seed:922+i*7+j})
 const [a,g,v,w]=b.units
 b.cur=a.uid;b.time=0;a.at=0;a.turns=1;a.speed=95
 a.i=at(b,3,4).i;v.i=at(b,4,4).i;w.i=at(b,7,2).i
 g.i=at(b,1,1).i;g.at=56;w.at=90;v.at=90
 if(j%2)v.held=j===1?'Lum Berry':'Sitrus Berry'
 if(j===2||j===4)for(const k of [v.i,v.i+1,w.i])b.tiles[k].kind='water'
 if(j>=3)v.hp=Math.ceil(v.max*.52)
 b.events=[];a.energy=a.cap
 for(const ball of balls)b.bag[ball]=2
 species.add(a.id);opponents.add(v.id)
 const original=JSON.stringify(b),p=compareOpponent(b,v)
 assert.equal(p.rows.length,a.moves.length)
 if(a.id===132)assert.equal(p.rows[0].m.name,'Transform')
 assert.equal(JSON.stringify(b),original)
 assert.equal(p.ball.name,ballChoices(b,a,v)[0].name)
 assert.equal(p.ball.chance,ballChoices(b,a,v)[0].chance)
 totals.battles++
 for(const {m,aim,hit,impact,walk,support,blocked,direct} of p.rows){
  const stamp=a.name+' vs '+v.name+', '+weather+', '+m.name
  totals.moves++
  if(support){totals.other++;continue}
  if(walk){totals.walk++;continue}
  if(blocked){totals.blocked++;continue}
  assert.ok(validTarget(b,a,m,b.tiles[aim]),stamp)
  assert.ok(affected(b,a,m,b.tiles[aim]).includes(v),stamp)
  assert.equal(hit.uid,v.uid)
  const f=structuredClone(b),actor=active(f),target=unit(f,v.uid)
  assert.ok(act(f,m,aim),stamp)
  assert.equal(f.casts.length,0,stamp+' pending')
  assert.equal(target.hp,hit.hp,stamp+' resulting HP')
  assert.equal(target.i,hit.landing??v.i,stamp+' tile')
  assert.equal(target.hp===0,hit.ko,stamp+' knockout')
  checkEffects(v,target,hit,stamp)
  if(impact.turn?.ticks&&actor.hp&&active(f)!==actor){
   const gain=m.delay?impact.rows.find(r=>r.uid===actor.uid)?.energy||0:0
   assert.equal(actor.energy,impact.turn.ep+gain,stamp+' EP')
  }
  if(hit.afterCatch){
   const best=ballChoices(f,actor,target).find(o=>o.name!=='Master Ball')
   assert.deepEqual(hit.afterCatch,{name:best.name,chance:best.chance},stamp+' best non-Master throw')
   totals.catch++
  }
  totals.resolved++;if(m.delay)totals.delayed++;if(hit.immune)totals.immune++;if(!direct)totals.indirect++
 }
}
assert.equal(species.size,151)
assert.equal(opponents.size,151)
assert.equal(totals.moves,599*skies.length)
console.log(totals)

