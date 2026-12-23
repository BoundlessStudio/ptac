import {challengeTemplate} from './community-fixture.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {ids,createMon,getLearn,species} from '../src/roster.js'
import {rental,companion,legalMoves,legalPartner} from '../src/community/design.js'
import {decodeCard,encodeCard} from '../src/community/codec.js'
import {buildMatch} from '../src/community/match.js'
import {moveNames,itemNames} from '../src/community/tables.js'
import {recallMove} from '../src/move-reminder.js'
import {auto} from '../src/ai.js'
import {alive} from '../src/combat.js'
import {encounter,settle} from '../src/campaign.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {draftPair} from './tower-fixture.mjs'
import {recruitTower} from '../src/tower.js'
import {runBattle,prizeFor} from '../src/challenges.js'
import {eight,save,viridian,visit} from './kanto-path.mjs'
import {postgame,withParty} from './kanto-fixtures.mjs'
import {encodeSave,restoreSave} from '../src/saves.js'
const stages={defense:-2,speed:3,spAttack:4}

test('The Community League keeps all 190 previous move indices and item IDs. Reset moves use two additional IDs',()=>{
 assert.equal(createHash('sha256').update(JSON.stringify([moveNames.slice(0,190),itemNames.slice(0,41)])).digest('hex'),'adf505c2b6028322e2c8fb397552060045f2fd4c21ff6ff51584cb6fd896d850')
 assert.deepEqual(itemNames.slice(41),['Float Stone','Magic Balloon','Charging Charm','Buddy Barrier','Rescue Hood','Rocky Helmet','Focus Sash'])
 assert.deepEqual(moveNames.slice(190,192),['Haze','Clear Smog'])
})
test('Every eligible species can recover its reset move in the Reminder, send a challenge and play that loadout',()=>{
 for(const [key,count] of [['Haze',41],['Clear Smog',13]]){
  let n=0
  for(const id of ids){
   const {levels,learn,name}=species[id],level=levels[learn.indexOf(key)]
   const mon=createMon(id,55,id,true)
   if(!level){
    assert.ok(!getLearn(mon).includes(key))
    assert.equal(recallMove(mon,0,key),undefined)
    assert.ok(!legalMoves(rental(id,55)).includes(key))
    assert.ok(!legalPartner({...companion(mon),moves:[key]}))
    continue
   }
   n++
   const before=createMon(id,level-1)
   assert.ok(!getLearn(before).includes(key),name)
   assert.equal(recallMove(before,0,key),undefined)
   const source=createMon(id,level)
   assert.ok(getLearn(source).includes(key))
   const original=structuredClone(source)
   for(const slot of [0,1,2,3]){
    const equipped=recallMove(source,slot,key)
    assert.ok(equipped,name)
    assert.equal(equipped.moves[slot],key)
    assert.equal(recallMove(equipped,slot,key),undefined)
    assert.deepEqual(source,original)
    const member=companion({...equipped,stages})
    assert.equal(member.stages,undefined)
    assert.ok(legalPartner(member))
    assert.ok(legalMoves(member).includes(key))
    assert.ok(!legalPartner({...member,stages}))
    const card=challengeTemplate()
    card.team=[member];card.levels=slot%2?'Original':'Level 50'
    const decoded=decodeCard(encodeCard(card)).card
    assert.deepEqual(decoded,card)
    const b=buildMatch(decoded,[rental(1)])
    const actor=b.units.find(u=>u.side===1)
    assert.equal(actor.moves[slot],key)
    assert.equal(actor.stages,undefined)
   }
  }
  assert.equal(n,count)
 }
})
function resume(c,b,ctx){
 for(const u of alive(b))u.stages=u.side?{speed:-1,defense:-3}:{...stages}
 const encoded=encodeSave(save(c,b,ctx))
 assert.ok(encoded,'valid suspension')
 const file=restoreSave(JSON.parse(encoded))
 assert.ok(file)
 for(const u of alive(file.b))assert.deepEqual(u.stages,b.units.find(a=>a.uid===u.uid).stages)
 assert.deepEqual(file.c,c)
 return file.b
}
function conclude(b){
 for(let n=0;n<300&&!b.end;n++)auto(b)
 assert.ok(b.end)
 assert.ok(b.units.every(u=>!u.stages))
 assert.ok(b.actions>0)
}
test('League progress carries health and valid statuses, never stages, through wins, losses, rematches and saved matches',()=>{
 for(const [rematch,solo] of [[false,true],[false,false],[true,false]]){
  const c=rematch?postgame():eight(viridian(),{check:false})
  if(rematch)visit(c,'indigo')
  if(!solo)withParty(c,[135,125,26,9,3,142],55)
  const before=structuredClone(c.box)
  assert.ok(enterLeague(c))
  const ctx=leagueContext(c),b=resume(c,encounter(c,ctx),ctx)
  assert.ok(b.units.find(u=>u.side&&u.id===87).moves.includes('Haze'))
  if(!rematch)assert.match(b.desc,/Haze.*Dewgong/)
  conclude(b)
  settle(c,b,ctx)
  assert.deepEqual(c.box,before)
  if(solo){
   assert.equal(b.end,'loss')
   assert.ok(!c.league)
   assert.ok(enterLeague(c))
  }else{
   assert.equal(b.end,'win')
   assert.equal(c.league.n,1)
   assert.ok(c.league.squad.some(m=>m.condition!=null))
  }
  assert.ok(c.league.squad.every(m=>!m.stages))
  assert.ok(encounter(c,leagueContext(c)).units.every(u=>!u.stages))
 }
})
test('A resumed Battle Tower team never passes stages to a second floor, rental recruit or campaign',()=>{
 const c=postgame(),before=structuredClone(c.box)
 const run=draftPair(c),ctx={kind:'tower',run}
 const b=resume(c,runBattle(run),ctx)
 conclude(b)
 assert.equal(b.end,'win')
 const {next}=prizeFor(c,b,ctx)
 assert.ok(next)
 assert.ok(recruitTower(next,0))
 assert.equal(next.squad.length,3)
 assert.ok(next.squad.every(m=>!m.stages))
 assert.ok(runBattle(next).units.every(u=>!u.stages))
 assert.deepEqual(c.box,before)
})
