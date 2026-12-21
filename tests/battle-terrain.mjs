// Commit each move in each cardinal sector of every authored battlefield.
// Keep the actual heights, rivers and obstacles. The starting positions are
// fixtures so a single impact can be observed without intervening decisions.
import assert from 'node:assert/strict'
import {battlefields,valid,wet,near,dist} from '../src/boards.js'
import {setup,customBattle,skirmishLevels} from '../src/challenges.js'
import {moves,moveInWeather,skies} from '../src/rules.js'
import {species,ids,createMon} from '../src/roster.js'
import {battle,active,unit,facing,attackFrom,validTarget,targets,act} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {selection,random} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'

const all=Object.values(moves)
const owners=all.map(m=>ids.filter(id=>species[id].learn.includes(m.name)))
// Sandbox exposes every move to every species. Test the player in both
// control modes and the opponent when both teams are under direct control.
const sandbox=process.argv.includes('--sandbox')
const total=all.length*(sandbox?ids.length*3:battlefields.length*4)
assert.equal(total,sandbox?86976:36864)
const seen=new Set(),surfaces=new Set()
const counters={tested:0,charged:0,rejected:0,diagonal:0,high:0,low:0,edge:0,wet:0,allyRisk:0,landings:0,changes:0}
function arrange(b,m,dir,roll,[u,g,observer,v,w,y]){
 const tiles=b.tiles.filter(valid)
 const offset=roll(tiles.length)
 for(let j=0;j<tiles.length;j++){
  const src=tiles[(offset+j)%tiles.length]
  u.i=src.i;u.dir=dir
  const choices=tiles.filter(t=>t!==src&&facing(src,t)===dir&&(m.r?attackFrom(b,u,m,t):dist(src,t)===1))
  if(!choices.length)continue
  const start=roll(choices.length)
  for(let k=0;k<choices.length;k++){
   const dest=choices[(start+k)%choices.length],t=m.r?dest:src
   const unoccupied=tiles.filter(c=>c!==src&&c!==dest)
   const far=unoccupied.filter(c=>!wet(c)&&c.kind!=='lava').sort((a,c)=>dist(c,t)-dist(a,t))[0]
   if(!far||dist(far,t)<6)continue
   observer.i=far.i
   const adjacent=near(b,src).filter(c=>valid(c)&&c!==dest&&c!==far)
   if(!adjacent.length)continue
   if(m.r&&m.target==='ally')g.i=dest.i
   else g.i=adjacent[roll(adjacent.length)].i
   const around=unoccupied.filter(c=>c!==far&&c.i!==g.i).sort((a,c)=>dist(a,t)-dist(c,t))
   v.i=(m.r&&['ally','empty'].includes(m.target)?around.shift():dest).i
   w.i=around.shift().i;y.i=around.shift().i
   if(validTarget(b,u,m,t))return {src,t,dest}
  }
 }
 assert.fail('no compatible angle')
}
function run(i,map,dir,j){
 const roll=random(i+7320),sky=skies[roll(skies.length)]
 const m=moveInWeather(all[j],sky)
 const id=sandbox?ids[Math.floor(i/3/all.length)]:owners[j][roll(owners[j].length)]
 const level=sandbox?skirmishLevels[roll(skirmishLevels.length)]:55
 const mon=createMon(id,level,i+1)
 mon.moves=[m.name,...species[id].learn.filter(k=>k!==m.name).slice(0,3)]
 const side=Number(sandbox&&i%3===2)
 let b
 if(sandbox){
  const rules=setup('sandbox','Standard',map)
  rules.teams[side]=[id,133,7]
  rules.teams[1-side]=[35,19,58]
  rules.custom[side+'-0']=mon
  Object.assign(rules,{weather:sky,level,manual:i%3!==0,seed:i+191,night:i%2===1})
  b=customBattle(rules)
  assert.ok(b.practice)
  assert.equal(b.manual,rules.manual)
  assert.equal(b.fieldLimit,0)
 }else b=battle({team:[mon,133,7],enemy:[35,19,58],map,level,fieldLimit:3,weather:sky,seed:i+191})
 assert.equal(b.id,map)
 const roster=side?[...b.units.slice(3),...b.units.slice(0,3)]:b.units
 const [u,g,observer]=roster
 assert.equal(u.side,side)
 assert.equal(u.id,id)
 assert.deepEqual(u.moves,mon.moves)
 Object.assign(b,{time:0,cur:u.uid,round:1,nextRound:105,events:[],log:[],casts:[],lightning:null})
 for(const a of b.units){
  Object.assign(a,{at:a===u?0:a===observer?56:90,status:{},turns:a===u?1:0,hp:a.max,moved:false,energy:a.cap,dir:roll(4)})
 }
 u.speed=72
 observer.at=(m.delay||0)+1
 if(m.effect==='baton'){
  // With all three on the board this move must be refused. Supply a
  // real reserve slot to test the pass on the very same terrain.
  const empty=JSON.stringify(b)
  assert.ok(!validTarget(b,u,m,b.tiles[u.i]))
  assert.ok(!act(b,m,u.i))
  assert.equal(JSON.stringify(b),empty)
  // Wild Pokémon have no Poké Balls. In a two-controller practice
  // game hand the test side over to a Trainer for this action.
  u.wild=false
  b.units.push({...structuredClone(g),wild:false,uid:++b.serial,index:3,reserve:true,restAt:0,i:-1,deployed:false})
 }
 if(m.p<0){u.hp=Math.ceil(u.max*.6);g.hp=Math.ceil(g.max*.4)}
 if(m.effect==='rest'&&['Insomnia','Vital Spirit'].includes(u.passive)){
  assert.ok(!validTarget(b,u,m,b.tiles[u.i]))
  u.passive='Run Away'
 }
 if(sandbox)u.energy=m.c
 const {src,t,dest}=arrange(b,m,dir,roll,roster)
 assert.equal(facing(src,dest),dir)
 invariant(b)
 const before=JSON.stringify(b),initial=JSON.parse(before)
 const legal=new Set(targets(b,u,m).map(c=>c.i))
 assert.ok(legal.has(t.i))
 const blocked=b.tiles.filter(c=>!legal.has(c.i))
 assert.ok(blocked.length)
 const invalid=blocked[roll(blocked.length)]
 assert.equal(preview(b,u,m,invalid),undefined)
 assert.equal(act(b,m,invalid.i),false)
 counters.rejected++
 const p=preview(b,u,m,t)
 assert.ok(p)
 assert.equal(JSON.stringify(b),before,'a preview or rejected action changed the battle')
 assert.equal(p.cells.length,new Set(p.cells).size)
 assert.ok(p.cells.every(k=>b.tiles[k]&&b.tiles[k].kind!=='void'))
 if(m.shape==='ring')assert.ok(!p.cells.includes(src.i))
 else assert.ok(p.cells.includes(t.i))
 if(m.r&&src.x!==t.x&&src.z!==t.z)counters.diagonal++
 if(src.h>t.h)counters.high++
 if(src.h<t.h)counters.low++
 if(!t.x||!t.z||t.x===b.w-1||t.z===b.h-1)counters.edge++
 if(wet(t))counters.wet++
 surfaces.add(t.kind)
 if(m.delay)counters.charged++
 if(p.risks.length){assert.ok(needsWarning(p));counters.allyRisk++}
 counters.landings+=p.landings.length
 assert.equal(act(b,m,t.i),true)
 invariant(b)
 assert.ok(b.end||active(b)===observer,'an unintended actor stepped in')
 assert.equal(b.casts.length,0)
 if(sandbox){
  assert.equal(u.energy,u.cap,'practice EP')
  assert.deepEqual(b.bag,initial.bag,'practice stock')
  assert.equal(b.units.some(v=>v.assist),false,'practice must not create live team prompts')
 }
 const casts=b.events.filter(e=>e.type==='cast')
 assert.equal(casts.length,1)
 const [cast]=casts
 assert.equal(cast.name,m.name)
 assert.equal(cast.to,t.i)
 assert.equal(cast.i,src.i)
 assert.deepEqual(cast.cells,p.cells,'highlighted area')
 for(const prev of initial.units){
  const after=unit(b,prev.uid)
  const row=p.rows.find(r=>r.uid===prev.uid)
  if(prev.reserve){
   assert.equal(p.turn.pivot.uid,prev.uid)
   assert.equal(after.i,p.turn.pivot.at)
   assert.equal(after.hp,prev.hp)
   assert.ok(!after.reserve)
   continue
  }
  assert.equal(after.i,row?.landing??prev.i,'landing '+prev.name)
  assert.equal(after.hp,row?.hp??prev.hp,'HP '+prev.name)
  const paid=prev.uid===u.uid?b.events.filter(e=>e.type==='hp'&&e.uid===u.uid&&e.amount>0&&
   ['Confusion','Recoil','Substitute'].includes(e.source)).map(({source,amount})=>({source,amount})):[]
  assert.deepEqual(row?.selfDamage||[],paid,'self-damage sources '+prev.name)
  const cost=paid.reduce((sum,e)=>sum+e.amount,0)
  if(prev.side===u.side&&after.hp<prev.hp-cost){
   assert.ok(p.risks.includes(prev.uid),'missing friendly-fire warning')
  }
 }
 for(const c of b.tiles){
  const a=initial.tiles[c.i]
  if(c.kind!==a.kind||c.h!==a.h||c.prop!==a.prop||!!c.burn!==!!a.burn||!!c.cloud!==!!a.cloud){
   assert.ok(Object.values(p.changes).some(indices=>indices.includes(c.i)),'unreported terrain '+c.i)
   counters.changes++
  }
 }
 const key=(sandbox?[id,m.name,side,b.manual]:[map,m.name,dir]).join('/')
 assert.ok(!seen.has(key))
 seen.add(key)
 counters.tested++
}
const trials=selection(total),errors={}
let failed=0
for(const i of trials){
 const dir=sandbox?Math.floor(i/3)%4:i%4
 const j=Math.floor(i/(sandbox?3:4))%all.length
 const map=battlefields[sandbox?(i*17+13)%battlefields.length:Math.floor(i/4/all.length)].id
 try{run(i,map,dir,j)}
 catch(e){
  const key=e.message.split('\n')[0]
  errors[key]=(errors[key]||0)+1
  if(failed++<16)console.error('node tests/battle-terrain.mjs '+(sandbox?'--sandbox ':'')+'--case='+i,map,dir,all[j].name,e.stack)
  if(!process.argv.includes('--diagnose'))throw e
 }
}
console.log(sandbox?'Sandbox':'Terrain and aim',counters,[...surfaces].sort(),errors)
assert.equal(failed,0,'failed terrain checks')
assert.equal(seen.size,trials.length)
if(trials.length===total){
 if(sandbox){
  for(const id of ids)for(const {name} of all)for(const [side,manual] of [[0,false],[0,true],[1,true]]){
   assert.ok(seen.has([id,name,side,manual].join('/')))
  }
 }else for(const {id} of battlefields)for(const {name} of all)for(let dir=0;dir<4;dir++)assert.ok(seen.has([id,name,dir].join('/')))
 assert.equal(counters.rejected,total)
 for(const [key,n] of Object.entries(counters))assert.ok(n>0,key)
}
