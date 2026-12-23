import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,clear,visit,rocketRoute,save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {habitats,postgame} from './kanto-fixtures.mjs'
import {setPlace} from '../src/kanto/travel.js'
import {localPool} from '../src/kanto/atlas.js'
import {wildTier,availablePool,wildRequirement} from '../src/kanto/populations.js'
import {missionAt} from '../src/kanto/progress.js'
import {trainerPreference,trainerStyle,rocketTeam,prepareMoves} from '../src/kanto/opponents.js'
import {gyms,rivalFirst,caps} from '../src/kanto/leaders.js'
import {adviceFor} from '../src/kanto/advice.js'
import {requests,storyline,catalogByKey,contextOf} from '../src/story.js'
import {encounter,expedition,opponentsFor,prepareExpedition,roamer,settle} from '../src/campaign.js'
import {expeditionHints,resolveTrail,syncBattleTrail,trailGoal} from '../src/trails.js'
import {rareTrail,shinyRates,rareSlotChance} from '../src/wild-odds.js'
import {ids,species,getLearn,createMon,wildMon,costForLevel,levelUp,derive} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {board,valid} from '../src/boards.js'
import {effectiveness} from '../src/combat.js'

function ranked(n,starter=1,seed=43){
 const c=viridian(starter,seed)
 c.badges=gyms.slice(0,Math.min(8,n)).map(g=>g.id)
 if(n>8)c.ending='Research'
 return c
}
const jobs=[...storyline,...requests].filter(q=>q.rocket||q.rival!=null)
function checkMoves(m,n){
 if(m.id===132)return assert.deepEqual(m.moves,['Transform'])
 assert.equal(new Set(m.moves).size,m.moves.length)
 assert.ok(m.moves.length<=4&&m.moves.length>=2)
 const modest=n<3||m.level<15,tier=n>0&&m.level>=10
 if(m.moves.length<4)assert.ok(getLearn(m).filter(k=>!modest||!moves[k].recharge&&!['Earthquake','Hydro Pump'].includes(k)&&moves[k].p<=(tier?29:24)&&moves[k].c<=(tier?4:3)).length<4)
 assert.ok(m.moves.every(k=>getLearn(m).includes(k)),m.id+': '+m.moves)
 assert.ok(m.moves.some(k=>moves[k].p>0&&moves[k].c<=2),m.id+': '+m.moves)
 if(n<3){
  assert.ok(!m.moves.includes('Hydro Pump')&&!m.moves.includes('Earthquake'))
  assert.ok(!m.moves.some(k=>moves[k].recharge||moves[k].p>(n?29:24)))
 }
}
test('Badge gates cover all 53 local populations, ordinary rolls, rare trails, tracked clues, late pins and the Champion',()=>{
 const distinct=new Set(habitats.map(p=>localPool(p).slice().sort().join(',')))
 assert.equal(distinct.size,53)
 let sources=0,locked=0,open=0
 for(const p of habitats){
  const full=localPool(p)
  sources+=full.length
  assert.equal(new Set(full).size,full.length)
  let previous=[]
  for(let tier=0;tier<=9;tier++){
   if(tier<9&&p.id==='cave')continue
   const c=ranked(tier)
   setPlace(c,p.id)
   const residents=availablePool(c,p)
   assert.ok(residents.some(id=>species[id].rarity===2),p.id)
   assert.ok(residents.filter(id=>species[id].rarity<2).length>=3,p.id)
   assert.ok(previous.every(id=>residents.includes(id)))
   if(tier===9)assert.deepEqual(residents,full)
   if(tier===0)assert.ok(residents.every(id=>!species[id].stage||[11,14].includes(id)))
   if(tier<=2)assert.ok(residents.every(id=>species[id].stage<2))
   previous=residents
   for(let seed=1;seed<=48;seed++){
    c.seed=seed
    const q=expedition(c)
    assert.equal(q.rare,rareTrail(c))
    assert.equal(new Set(q.enemy).size,q.enemy.length)
    assert.ok(q.enemy.every(id=>residents.includes(id)))
    if(q.rare)assert.equal(q.enemy[0],roamer(c))
    assert.ok(Math.abs(1-(1-rareSlotChance(c.region,q.enemy.length))**q.enemy.length-(.09+.03*c.region))<1e-10)
   }
   for(const id of full){
    c.trail=id;c.clues={[id]:trailGoal}
    const q=expedition(c,{rare:true})
    assert.equal(q.enemy[0],roamer(c))
    if(!residents.includes(id)){
     locked++
     assert.equal(q.trail,undefined)
     assert.ok(!q.enemy.includes(id))
     assert.equal(expeditionHints(c,q).pin,wildRequirement(c,id))
     const b=encounter(c,{expedition:q})
     syncBattleTrail(c,b,q)
     assert.equal(b.trailUid,undefined)
     c.clues={}
     resolveTrail(c,b,{...q,trail:id},[])
     assert.deepEqual(c.clues,{})
    }else{
     open++
     assert.equal(q.trail,id)
     const match=opponentsFor(c,{expedition:q}).find(v=>v.id===id)
     assert.ok(match,p.id+' '+tier+' '+id)
     checkMoves(match,tier)
     if(p.id==='cave')assert.ok(match.level>=48)
    }
   }
  }
 }
 assert.deepEqual({locked,open},{locked:782,open:5414})
 assert.equal(sources,634)
 assert.deepEqual(shinyRates,{wild:512,leader:256,event:64,legendary:4096})
})
test('Previously exposed early evolutions cannot bypass the gates by seed, roster shrink, stale preview or tracking',()=>{
 for(const [where,seed,id] of [['r1',37,18],['viridian',13,34],['cerulean',8,130]]){
  const c=viridian(1,seed)
  setPlace(c,where)
  const q=prepareExpedition(c)
  assert.ok(!q.enemy.includes(id))
  c.hunt.enemy[0]=id
  c.trail=id;c.clues={[id]:2}
  assert.ok(!prepareExpedition(c).enemy.includes(id))
  assert.match(adviceFor(c,'Tracking',{id}).text,/Badges/)
  c.badges=gyms.slice(0,wildTier(id)).map(g=>g.id)
  delete c.hunt
  const [m]=opponentsFor(c,{expedition:expedition(c)}).filter(m=>m.id===id)
  // Unlocking a species doesn't raise the local level of a training route.
  const [lo,hi]=where==='r1'?[2,5]:where==='viridian'?[3,6]:[27,30]
  assert.ok(m.level>=lo&&m.level<=hi)
 }
 assert.equal(wildRequirement(viridian(),149),'Become Champion')
 assert.equal(wildRequirement(viridian(),17),'1 Badge')
 assert.equal(wildRequirement(viridian(),16),'')
})
test('Every rival and Rocket lineup follows the Badge tier and story, preserves starter choice and carries legal loadouts',()=>{
 assert.equal(jobs.length,20)
 const choices=new Set()
 for(const starter of [1,4,7,25])for(let n=0;n<=8;n++)for(const threat of [0,8]){
  const c=ranked(n,starter)
  c.heat=threat
  for(const base of jobs){
   const q=missionAt(c,base),team=opponentsFor(c,contextOf(q))
   assert.deepEqual(team.map(m=>m.id),q.enemy)
   assert.equal(new Set(q.enemy).size,q.enemy.length)
   assert.ok(q.enemy.length<=6)
   if(q.rival===0){
    assert.deepEqual(q.enemy,[rivalFirst(starter)])
    assert.deepEqual(team[0].moves,['Tackle'])
    continue
   }
   if(q.rival===6&&n<8)continue
   if(!n){
    assert.ok(q.enemy.every(id=>!species[id].stage),q.key)
    assert.ok(q.enemy.length<=3)
   }
   if(q.rival){
    assert.equal(q.enemy[0],n<1?16:n<4?17:18)
    assert.equal(q.enemy.at(-1),starter===25?(n<4?133:135):rivalFirst(starter)+(n<1?0:n<4?1:2))
   }else assert.deepEqual(q.enemy,rocketTeam(c,base))
   if(['guard','block','survive'].includes(q.objective))assert.equal(q.enemy.length,n>=3?3:2)
   else if(n>=6)assert.ok(q.enemy.length>=4,q.key)
   for(const m of team)checkMoves(m,n)
   const style=trainerStyle(c,q)
   if(style)choices.add(style)
  }
 }
 assert.ok(choices.size>=5)
})
test('A late rival changes openings without rerolling the same five partners or a suspended battle',()=>{
 for(const first of [1,4,7,25]){
  const c=viridian(first),cover=first===4?59:130,ace=first===25?135:rivalFirst(first)+2
  const usual=[18,65,112,cover,ace]
  const openings={riverside:usual,ship:[18,cover,65,112,ace],farewell:[18,112,cover,65,ace],lift:[18,65,cover,112,ace]}
  for(let i=0;i<6;i++)for(const prefix of ['coach','gym'])clear(c,prefix+i,{check:false})
  for(const key of rocketRoute){
   if(openings[key]){
    visit(c,catalogByKey[key].place)
    const q=missionAt(c,catalogByKey[key]),ctx=contextOf(q)
    assert.deepEqual(q.enemy,openings[key])
    // The original river order in this same encounter gives the same
    // individual rolls, even when the partner now starts on another tile.
    const original=opponentsFor(c,ctx,{...q,rival:2,enemy:usual})
    assert.deepEqual(opponentsFor(c,ctx),openings[key].map(id=>original.find(m=>m.id===id)))
    const b=encounter(c,ctx),reload=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
    const leads=field=>field.units.filter(v=>v.side&&!v.reserve).map(v=>v.id)
    assert.deepEqual(leads(b),openings[key].slice(0,3))
    assert.deepEqual(leads(reload.b),leads(b))
   }
   clear(c,key,{check:false})
   if(key==='lift')break
  }
 }
})
test('The original learnset stays intact even when the opponent picks a different set of four moves',()=>{
 for(const id of ids)for(const lv of [2,5,6,10,15,55]){
  const m=createMon(id,lv),owned=getLearn(m)
  const n=lv>=15?3:lv>=10?1:0
  prepareMoves(m,{wild:true},n)
  assert.deepEqual(getLearn(m),owned)
  checkMoves(m,n)
 }
 assert.ok(!getLearn(createMon(27,18)).includes('Earthquake'))
 assert.ok(getLearn(createMon(27,19)).includes('Earthquake'))
 assert.ok(getLearn(createMon(130,6)).includes('Hydro Pump'))
})
test('Every rematch changes weather and playable lanes while keeping deployment, traversal, the original gym and trainer cues intact',()=>{
 const c=postgame()
 const identities=new Set()
 for(const g of gyms){
  const key='rematch'+g.id
  const q=missionAt(c,catalogByKey[key]),original=board(g.map)
  const b=encounter(c,contextOf(q))
  assert.notEqual(b.weather,g.weather,g.name)
  assert.ok(q.setup&&q.talk.some(([,line])=>line===q.setup))
  assert.notDeepEqual(b.tiles,original.tiles)
  for(const t of b.tiles){
   const prev=original.tiles[t.i]
   if(t.x<3||t.x>7)assert.deepEqual(t,prev)
   assert.equal(!!valid(t),!!valid(prev))
   assert.equal(t.prop,prev.prop)
  }
  assert.deepEqual(board(g.map),original)
  assert.equal(b.trainerStyle,trainerStyle(c,{gymId:g.id}))
  identities.add(b.trainerStyle)
 }
 assert.equal(identities.size,8)
 for(const e of Array.from({length:5},(_,league)=>trainerStyle(c,{league})))identities.add(e)
 assert.equal(identities.size,13)
 const src={h:3,kind:'stone'},t={h:1,kind:'water'}
 assert.equal(trainerPreference('',moves.Tackle,src,t),0)
 assert.equal(trainerPreference('tide',moves.Tackle,src,t),.6)
 assert.equal(trainerPreference('ridge',moves.Tackle,src,t),.6)
 assert.equal(trainerPreference('ridge',moves.Tackle,t,src),0)
 assert.equal(trainerPreference('tempo',moves.Agility,t,src),1)
 assert.ok(trainerPreference('coverage',moves.Thunderbolt,t,src,species[7],effectiveness)>1)
})
test('Training yields no hidden EXP at the cap and the next Badge reopens growth. Evolved partners gain stats and options',()=>{
 for(let n=0;n<8;n++){
  const c=ranked(n),level=caps[n]
  const m=c.box[0]=createMon(1,level-1)
  m.xp=costForLevel(m.level)-1
  const ctx={expedition:expedition(c)},b=encounter(c,ctx)
  b.end='win'
  const report=settle(c,b,ctx)
  assert.deepEqual([m.level,m.xp,report.growth[0].xp],[level,0,1])
  assert.equal(levelUp(m,100000,level),0)
  assert.equal(m.xp,0)
  assert.equal(levelUp(m,costForLevel(level),caps[n+1]),1)
 }
 for(const [a,z] of [[1,2],[4,5],[7,8],[16,17],[129,130]]){
  const p=createMon(a,20),q={...p,id:z,legacy:getLearn(p)}
  assert.ok(derive(q).max>=derive(p).max)
  assert.ok(getLearn(q).length>=getLearn(p).length)
 }
})

test('Even when a partner can heal, a wild move replacement leaves at least one affordable damaging move',()=>{
 for(const id of ids)for(const level of [8,11,18,36,55])for(let i=0;i<60;i++){
  const m=wildMon(id,level,.37,false,i/60)
  if(id===132)assert.deepEqual(m.moves,['Transform'])
  else assert.ok(m.moves.some(k=>moves[k].p>0&&moves[k].c<=2),id+' '+level+' '+m.moves)
 }
})
