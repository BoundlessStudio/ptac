import {challengeTemplate} from './community-fixture.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crc32,decodeCard,encodeCard,prefix,rawCard,readRaw,cardId} from '../src/community/codec.js'
import {newChallenge,loaners,rental,companion,legalPartner,legalMoves,applyFormat,resetGoal,fromTemplate,deployment,prepared,
 validate,strategies,supplies,formats,requireWin,teamOK} from '../src/community/design.js'
import {goals,moveNames} from '../src/community/tables.js'
import {moves} from '../src/rules.js'
import {buildMatch,replay,executeCommand,command,summary,openCard,publishable} from '../src/community/match.js'
import {active,fieldCap,alive,replacements,movement,where,unit,actions,targets,reserves} from '../src/combat.js'
import {ids,species,createMon,getLearn} from '../src/roster.js'
import {viridian} from './kanto-path.mjs'

function simulate(c,player=null){
 const b=buildMatch(c,player||loaners()),tape=[]
 for(let i=0;!b.end&&i<600;i++){
  const turn=b.replacement?command(b,'replace',replacements(b)[0].uid):command(b)
  tape.push(...executeCommand(b,turn,true))
 }
 assert.ok(b.end)
 const again=replay(c,player||loaners(),tape)
 assert.deepEqual(summary(again),summary(b))
 return {b,tape}
}

import {readFileSync} from 'node:fs'
test('The combat update rejects a genuine pre-update card before interpreting any move index',()=>{
 const old=readFileSync(new URL('./fixtures/v1-card.txt',import.meta.url),'utf8').trim()
 assert.throws(()=>decodeCard(old),/Unsupported Challenge Card version.*new card/)
 assert.throws(()=>openCard(old),/Unsupported Challenge Card version.*new card/)
 const c=challengeTemplate(),packet=rawCard(c)
 assert.equal(c.version,2)
 // Isolate the two version checks. An otherwise valid current card
 // inside an older envelope must fail before decoding its move IDs.
 const current=Buffer.from(encodeCard(c).slice(prefix.length),'base64url')
 current[0]=1
 current.writeUInt32BE(crc32(current.subarray(0,-4)),current.length-4)
 assert.throws(()=>decodeCard(prefix+current.toString('base64url')),/Unsupported Challenge Card version/)
 packet[0]=1
 assert.throws(()=>readRaw(packet.subarray(0,1)),/Unsupported Challenge Card version/)
 assert.throws(()=>readRaw(packet),/Unsupported Challenge Card version/)
 assert.deepEqual(decodeCard(encodeCard(c)).card,c)
})
test('v2 fixed IDs, 151 species, shiny and repeated partners, legal training and one to six slots',()=>{
 assert.deepEqual([...moveNames].sort(),Object.keys(moves).sort())
 const c=challengeTemplate();c.name='東京 • Café 🌱';c.author='水のジム'
 for(const id of ids){
  const m=loaners([id])[0];m.skills=[0,3,5,6];m.held='Leftovers';m.iv=[0,1,2,3,1,0];m.luminous=true
  c.team=Array.from({length:1+id%6},(_,i)=>({...m,luminous:i%2===0}))
  assert.ok(teamOK(c.team),species[id].name)
  assert.deepEqual(decodeCard(encodeCard(c)).card,c)
  assert.deepEqual(legalMoves(m).filter(key=>getLearn(m).includes(key)),getLearn(m))
 }
 const mon=createMon(25,55);mon.nickname='Secret';mon.met={place:'somewhere'}
 const copy=companion(mon)
 assert.equal(copy.nickname,undefined);assert.equal(copy.met,undefined)
 assert.equal(legalPartner({...copy,coins:5}),false)
 assert.equal(legalPartner({...copy,moves:['Transform']}),false)
 assert.equal(legalPartner({...copy,moves:['Thunderbolt','Thunderbolt']}),false)
 assert.equal(legalPartner({...copy,level:1,skills:[1]}),false)
})
test('every field, starting count, objective and AI style. The map frame never drops a tile',()=>{
 const c=challengeTemplate()
 for(let id=0;id<48;id++){
  c.map=fromTemplate(id)
  c.map.starts=[[12,23],[20,31]]
  c.map.starts=[[],[]]
  c.strategy=strategies[id%strategies.length];c.active=2+id%2;c.night=!!(id%2)
  c.items=supplies[id%4];c.blind=!!(id%3)
  for(const objective of goals){
   c.limit=objective==='escape'?5:16;c.objective=objective;resetGoal(c)
   assert.deepEqual(decodeCard(encodeCard(c)).card,c)
   const b=buildMatch(c,loaners())
   assert.equal(b.objective,c.objective)
   for(const i of [0,1]){
    assert.equal(fieldCap(b,i),c.active)
    assert.equal(alive(b).filter(u=>u.side===i&&u.index!=null).length,c.active)
   }
  }
 }
})
test('full custom fields preserve geometry, architecture, starts, goal, badge and dialogue',()=>{
 const c=challengeTemplate()
 c.map=fromTemplate(1)
 for(const tile of c.map.tiles)Object.assign(tile,{h:1,kind:'grass',prop:''})
 Object.assign(c.map,{feature:'port',starts:[[62,50],[38,82]],goal:44})
 c.map.tiles[24].prop='rock';c.map.tiles[67].h=4
 Object.assign(c,{weather:'Rain',night:true,format:'Gym',objective:'control',specialty:'Dragon',opening:'電気！',blind:true,revision:7})
 Object.assign(c.badge,{shape:'Coin',symbol:'Moon',color:'Ruby',border:'Copper',gem:'Topaz'})
 assert.deepEqual(openCard(publishable(c)).card,c)
 const b=buildMatch(c,loaners())
 assert.deepEqual(b.units.filter(x=>!x.reserve).map(x=>x.i),[62,50,38,82])
 const id=cardId(c)
 c.limit++
 assert.notEqual(cardId(c),id)
 c.map.starts[0].push(38)
 assert.throws(()=>validate(c),/separate/)
})
test('reject disconnected boards, trapped starts, inaccessible objectives and bad round limits',()=>{
 const c=challengeTemplate()
 c.map=fromTemplate(1)
 for(const tile of c.map.tiles)Object.assign(tile,{h:1,kind:'grass',prop:''})
 const base=structuredClone(c.map)
 c.map.starts=[[11,22],[21,32]]
 for(const t of c.map.tiles)if(t.x>=2&&t.x<=8)t.kind='void'
 assert.throws(()=>deployment(c,c.team),/cannot meet/)
 c.map=structuredClone(base);c.map.starts[0].push(0)
 c.map.tiles[0].h=6
 assert.throws(()=>buildMatch(c,c.team))
 c.map=structuredClone(base);c.map.goal=0;c.objective='escort';c.map.tiles[0].h=6
 assert.throws(()=>buildMatch(c,c.team),/unreachable/)
 c.limit=49
 assert.throws(()=>validate(c))
 c.limit=2;c.objective='control'
 assert.throws(()=>validate(c))
})
test('unsupported, truncated, conflicting, untrusted, malformed and excessive card data',()=>{
 const c=challengeTemplate(),bytes=rawCard(c)
 assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926)
 for(let i=0;i<bytes.length;i++)assert.throws(()=>readRaw(bytes.slice(0,i)))
 assert.throws(()=>readRaw(Uint8Array.of(8,...bytes.slice(1))),/version/)
 assert.throws(()=>readRaw(Uint8Array.of(...bytes,1)))
 const url=encodeCard(c)
 for(let i=prefix.length;i<url.length;i+=13)assert.throws(()=>decodeCard(url.slice(0,i)+(url[i]==='a'?'b':'a')+url.slice(i+1)))
 for(const s of ['https://example.com/path','javascript:alert(1)',url+'?redirect=1',prefix+'A'.repeat(5000),url.slice(0,-2),{},null])assert.throws(()=>decodeCard(s))
 for(const edit of [{name:'<script>no'},{version:1},{version:3},{author:'\u202eGame'},{levels:'250'},{team:[]},{team:loaners([1,2,3,4,5,6,7])},{coins:9},{strategy:'inherited'},{active:6},{blind:1}])
  assert.throws(()=>encodeCard({...c,...edit}))
 assert.throws(()=>encodeCard(c,Array(3600).fill(12)))
 assert.throws(()=>openCard(encodeCard(c,[0])))
})
test('every format plays real combat. Fixed teams and mirrors require a valid replay',()=>{
 for(const format of formats){
  const c=applyFormat(challengeTemplate(),format)
  c.team=loaners([19]);c.levels='Original';c.team[0].level=5
  if(c.allies)c.allies=loaners([150,9,25])
  const {b,tape}=simulate(c)
  if(!requireWin(c)){
   assert.equal(openCard(publishable(c)).id,cardId(c))
  }else{
   assert.throws(()=>publishable(c))
   assert.throws(()=>openCard(encodeCard(c)))
   assert.throws(()=>openCard(encodeCard(c,[99])))
   if(b.end==='win'){
    const card=openCard(publishable(c,tape))
    assert.equal(card.id,cardId(c))
    assert.deepEqual(card.tape,tape)
    assert.throws(()=>publishable(c,tape.slice(0,-1)))
   }else assert.throws(()=>publishable(c,tape))
  }
 }
})
test('manual move and undo, switching rests a reserve, medicines, repeatable AI and timeout',()=>{
 const c=challengeTemplate();c.items='Medicine';c.team=loaners([143,74,7]);c.limit=1
 const team=loaners([101,135,9,150]),b=buildMatch(c,team)
 assert.equal(active(b).side,0)
 const v=active(b),origin=v.i
 const i=[...movement(b,v).keys()].find(k=>k!==origin)
 executeCommand(b,command(b,'move',i))
 assert.equal(v.i,i)
 executeCommand(b,[2])
 assert.equal(v.i,origin)
 v.energy=0
 const uid=reserves(b,v)[0].uid
 executeCommand(b,command(b,'switch',uid))
 assert.equal(unit(b,uid).i,origin)
 assert.ok(v.reserve)
 while(!b.end)executeCommand(b,[0])
 assert.ok(v.energy>0)
 assert.equal(b.end,'loss')
 assert.equal(b.round,2)
 const d=buildMatch(c,team)
 const actor=active(d)
 const move=actions(actor,d).find(m=>targets(d,actor,m).length)
 if(move){const target=targets(d,actor,move)[0];assert.ok(target);assert.ok(command(d,'act',move,target.i)[0]>=9)}
 assert.throws(()=>executeCommand(d,[5,999]))
 assert.throws(()=>executeCommand(d,[4,20]))
 assert.throws(()=>executeCommand(d,[12,233,0]))
})
test('copying an official team for play leaves every campaign field untouched',()=>{
 const source=viridian(1)
 const before=structuredClone(source)
 const c=newChallenge(source);c.format='Gym'
 const card=decodeCard(encodeCard(c)).card
 for(const level of ['Original','Level 50']){
  card.levels=level
  for(const items of supplies){
   card.items=items
   const team=loaners([2,3,7]);team[0].held='Leftovers'
   const u=prepared(card,team)[0]
   assert.equal(!!u.held,['Medicine','Held only'].includes(items))
   const b=buildMatch(card,team)
   assert.equal(!!b.bag.Potion,items.startsWith('Medicine'))
   assert.equal(unit(b,b.mark).level,level==='Original'?5:50)
  }
 }
 assert.deepEqual(source,before)
})
