import test from 'node:test'
import assert from 'node:assert/strict'
import {firstPartner,trainerName,numberForTrainer,choosePartner,rememberTeam} from '../src/trainer.js'
import {species,createMon,derive,health} from '../src/roster.js'
import {openingTeam} from '../src/catalog.js'
import {restoreSave,validSave} from '../src/saves.js'
import {newCampaign,openField,healAtCentre,climate,roamer,expedition,encounter,settle} from '../src/campaign.js'
import {crests,storyline} from '../src/story.js'

const home=c=>({version:2,c,home:true})
const copy=x=>JSON.parse(JSON.stringify(x))
test('Every partner choice leads the opening party, keeps four moves and follows the same Pokémon through PC and evolution',()=>{
 for(const id of openingTeam){
  const c=newCampaign(),m=c.box[openingTeam.indexOf(id)],number=numberForTrainer(),orig=copy(c)
  assert.ok(number>=10000&&number<=99999)
  assert.equal(choosePartner(c,{first:id,number,name:'  Jo &   <Kai> '}),true)
  assert.deepEqual(c.trainer,{name:'Jo & Kai',number,first:id})
  assert.equal(c.box[c.order[0]],m)
  assert.equal(m.bond,25)
  assert.equal(firstPartner(c),m)
  assert.deepEqual(c.order.slice(1),orig.order.filter(n=>n!==openingTeam.indexOf(id)))
  const b=openField(c,'Standard')
  assert.equal(b.units[0].id,id)
  assert.equal(b.units.filter(u=>!u.side&&!u.reserve).length,2)
  assert.equal(c.box.length,4)
  assert.ok(c.box.every((p,k)=>p.moves.length===4&&p.moves.join()===orig.box[k].moves.join()))
  assert.ok(validSave({version:2,c,b,ctx:{main:0},home:false}))
  const before=copy(c)
  assert.equal(choosePartner(c,{first:7,name:'Changed',number}),false)
  assert.deepEqual(c,before)
  c.order.shift()
  c.box.push(createMon(id))
  m.nickname='First'
  while(species[m.id].evolutions.length){
   m.id=species[m.id].evolutions[0][0]
   assert.equal(firstPartner(c),m)
   assert.equal(firstPartner(restoreSave(copy(home(c))).c).nickname,'First')
  }
 }
})
test('Registration rejects an invalid ID or species, cleans names, and preserves older files',()=>{
 const c=newCampaign()
 const legacy=home(c)
 assert.deepEqual(restoreSave(copy(legacy)),legacy)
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
  const c=newCampaign()
  c.day=3;c.hour=hour;c.trail=133;c.bag['Poké Ball']=0;c.clues={133:1}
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
 const c=newCampaign()
 choosePartner(c,{number:31122,first:1,name:'Lina'})
 c.box[3].nickname='Buds'
 c.box.push(createMon(10,32,2,true),createMon(16,31,3))
 c.order.push(4,5)
 for(const q of storyline){
  c.region=q.region
  const ctx={main:q.n}
  const b=encounter(c,ctx)
  b.end='win'
  const r=settle(c,b,ctx)
  if(q.gym){
   assert.equal(r.badge,crests[q.region])
   assert.equal(c.badges.length,q.region+1)
  }
  if(q.n<31)assert.equal(c.hall,undefined)
 }
 assert.equal(c.badges.length,8)
 assert.ok(c.ending)
 const record=copy(c.hall)
 assert.equal(record.name,'Lina')
 assert.equal(record.team[0].nickname,'Buds')
 assert.deepEqual(record.team.map(m=>m.id),[1,25,4,7,10,16])
 assert.equal(record.team[4].luminous,true)
 assert.ok(record.team.every(m=>m.moves.length===4))
 c.trainer.name='Rose';c.box[3].nickname='Change';c.box[3].moves.reverse();c.order.reverse();c.day++
 rememberTeam(c)
 assert.deepEqual(c.hall,record)
 assert.deepEqual(restoreSave(copy(home(c))).c.hall,record)
 for(const edit of [v=>v.team[0].id=152,v=>v.team.push(v.team[0]),v=>v.team[0].moves.push('Mystery'),v=>v.name='<tag>',v=>v.day=c.day+1]){
  const d=copy(home(c));edit(d.c.hall)
  assert.equal(restoreSave(d),null)
 }
 delete c.hall
 assert.ok(validSave(home(c)))
})

