import {viridian,save,helper,clear,rocketRoute,visit,champion} from './kanto-path.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {firstPartner,trainerName,numberForTrainer,choosePartner,rememberTeam} from '../src/trainer.js'
import {species,createMon,derive,health} from '../src/roster.js'
import {starters} from '../src/trainer.js'
import {restoreSave,validSave} from '../src/saves.js'
import {newCampaign,openField,healAtCentre,climate,roamer,expedition,encounter,settle} from '../src/campaign.js'
import {crests,storyline} from '../src/story.js'

const home=c=>save(c)
const copy=x=>JSON.parse(JSON.stringify(x))
test('Every partner choice leads the opening party, keeps four moves and follows the same Pokémon through PC and evolution',()=>{
 assert.deepEqual(starters,[1,4,7,25])
 for(const id of starters){
  const c=newCampaign(),number=numberForTrainer()
  assert.ok(number>=10000&&number<=99999)
  assert.equal(choosePartner(c,{first:id,number,name:'  Jo &   <Kai> '}),true)
  assert.deepEqual(c.trainer,{name:'Jo & Kai',number,first:id})
  const m=c.box[c.order[0]]
  assert.equal(id,m.id)
  assert.equal(m.bond,25)
  assert.equal(firstPartner(c),m)
  assert.deepEqual(c.order,[0])
  const b=openField(c,'Standard')
  assert.equal(b.units[0].id,id)
  assert.equal(b.units.filter(u=>!u.side&&!u.reserve).length,1)
  assert.equal(b.units.filter(u=>u.side).length,1)
  assert.equal(b.units.at(-1).id,({1:4,4:7,7:1,25:133})[id])
  assert.deepEqual(b.units[0].moves,[id===25?'Iron Tail':'Tackle'])
  assert.equal(c.box.length,1)
  assert.deepEqual(m.moves,createMon(id,5).moves)
  assert.equal(m.moves.length,4)
  assert.ok(validSave(save(c,b,{main:0})))
  const before=copy(c)
  assert.equal(choosePartner(c,{first:7,name:'Changed',number}),false)
  assert.deepEqual(c,before)
  helper(c,id)
  c.order.shift()
  m.nickname='First'
  while(species[m.id].evolutions.length){
   const next=species[m.id].evolutions[0][0]
   Object.assign(m,createMon(next,36),{nickname:'First'})
   c.caught.push(next);c.seen.push(next)
   assert.equal(firstPartner(c),m)
   assert.equal(firstPartner(restoreSave(copy(home(c))).c).nickname,'First')
  }
 }
})
test('Registration rejects an invalid ID or species, cleans names and rejects an unregistered or older file',()=>{
 const c=newCampaign()
 const legacy=home(c)
 assert.equal(restoreSave(copy(legacy)),null)
 assert.equal(restoreSave({...legacy,version:2}),null)
 assert.equal(firstPartner(c),c.box[0])
 assert.equal(trainerName('  <A>  B   '),'A B')
 assert.equal(trainerName('1234567890123 4'),'1234567890123')
 assert.equal(trainerName('A\nB'), 'AB')
 for(const t of [{first:4,number:9999},{first:7,number:100000},{first:133,number:22000},null]){
  const old=copy(c)
  assert.equal(choosePartner(c,t),false)
  assert.deepEqual(c,old)
 }
 choosePartner(c,{first:7,number:28111})
 for(const x of [{first:151},{name:'<i>'},{name:'123456789012345'},{name:[]},{number:'28111'},{number:100000}]){
  const d=copy(home(c))
  Object.assign(d.c.trainer,x)
  assert.equal(restoreSave(d),null)
 }
})
test('Centre treatment covers the PC, keeps wild encounters identical, and cannot grant items or progress',()=>{
 for(const hour of [0,5,6,7,12,18,19,23]){
  const c=fieldParty()
  c.day=3;c.hour=hour;c.trail=16;c.bag['Poké Ball']=0;c.clues={16:1}
  c.box.push(createMon(5,19,42))
  const ok=copy(c)
  c.box.forEach((m,i)=>m.condition=i*.25)
  c.box.at(-1).condition=0
  c.box[0].condition=1
  const wild=expedition(c),weather=climate(c),wander=roamer(c)
  assert.equal(healAtCentre(c),4)
  assert.ok(c.box.every(m=>health(m)===derive(m).max))
  assert.deepEqual(c,ok)
  assert.deepEqual(expedition(c),wild)
  assert.equal(weather,climate(c))
  assert.equal(wander,roamer(c))
  assert.equal(healAtCentre(c),0)
  assert.deepEqual(c,ok)
 }
})
test('Badge presentations use the right Gym and the Hall of Fame keeps a single independent team after the finale',()=>{
 const c=fieldParty(1234)
 c.trainer.name='Lina'
 c.box[0].nickname='Buds'
 helper(c,10);helper(c,16)
 c.box[4].luminous=true;c.order=[0,1,2,3,4,5]
 const order=[5,1,3,6,4,2,0,7]
 for(const i of order){
  if(i===7)for(const k of rocketRoute)clear(c,k)
  clear(c,'coach'+i)
  const {r}=clear(c,'gym'+i)
  assert.equal(r.badge,crests[i])
  assert.deepEqual(c.badges,order.slice(0,order.indexOf(i)+1))
  assert.equal(c.hall,undefined)
 }
 for(const key of ['boulder','gate','summit'])clear(c,key)
 visit(c,'indigo')
 champion(c)
 assert.equal(c.badges.length,8)
 assert.ok(c.ending)
 const record=copy(c.hall)
 assert.equal(record.name,'Lina')
 assert.equal(record.team[0].nickname,'Buds')
 assert.deepEqual(record.team.map(m=>m.id),[1,25,4,7,10,16])
 assert.equal(record.team[4].luminous,true)
 assert.ok(record.team.every(m=>m.moves.length===4))
 c.trainer.name='Rose';c.box[0].nickname='Change';c.box[0].moves.reverse();c.order.reverse();c.day++
 rememberTeam(c)
 assert.deepEqual(c.hall,record)
 assert.deepEqual(restoreSave(copy(home(c))).c.hall,record)
 for(const edit of [v=>v.team[0].id=152,v=>v.team.push(v.team[0]),v=>v.team[0].moves.push('Mystery'),v=>v.name='<tag>',v=>v.day=c.day+1]){
  const d=copy(home(c));edit(d.c.hall)
  assert.equal(restoreSave(d),null)
 }
 delete c.hall
 assert.ok(!validSave(home(c)))
})

