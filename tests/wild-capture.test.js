// The game rounds once, to an integer percentage. Use the exact numerator
// in 1/(255 * max HP) points so half ties stay exact in the expectation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldParty} from './kanto-fixtures.mjs'
import {clear,visit,verify} from './kanto-path.mjs'
import {field} from './combat-fixture.mjs'
import {wildIds} from './wild-reference.mjs'
import {dex,skies} from './contract/reference.mjs'
import {fighter} from './contract/oracle.mjs'
import {revealExpedition,expedition,encounter} from '../src/campaign.js'
import {itemMove,act,move,active,captureOdds,catchGuide,ballChoices,validTarget} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'
import {balls} from '../src/balls.js'
import {createMon,species} from '../src/roster.js'

const width=2**32
function setRoll(b,value){
 b.seed=Math.imul(value-1013904223,4276115653)>>>0
 assert.equal((b.seed*1664525+1013904223)%width,value)
}
function checkThrow(b,u,v,m,expected,roll,label){
 setRoll(b,roll)
 const left=b.bag[m.name],t=b.tiles[v.i]
 assert.ok(validTarget(b,u,m,t),label+' legal throw')
 const before=b.seed
 assert.deepEqual(preview(b,u,m,t).rows,[{uid:v.uid,chance:expected}],label+' preview')
 assert.equal(catchGuide(b,u,v,m).chance,expected,label+' advice')
 assert.equal(b.seed,before,label+' preview spent a draw')
 assert.ok(act(b,m,v.i),label+' refused throw')
 const caught=roll*100<expected*width
 assert.equal(b.events.find(e=>e.type==='capture')?.success,caught,label+' throw at '+roll)
 assert.equal(b.bag[m.name],left-1,label+' spend')
 assert.deepEqual(b.captured,caught?[v.uid]:[],label+' result')
 if(caught)assert.deepEqual([v.caughtIn,v.caughtRound,v.caughtUnhurt],[m.name,1,false],label+' catch record')
}

test('Previously scouted Route 1 Pidgey at 51 of 124 HP rounds 58.5% up to 59% in the guide, target preview, confirmation and throw',()=>{
 const c=fieldParty(0)
 for(const i of [0,1])for(const k of ['coach','gym'])clear(c,k+i)
 visit(c,'r1')
 for(const m of c.box)m.level=20
 Object.assign(c,{hour:8,day:5,seed:0})
 // Keep the original Lv. 20 rounding boundary in a legacy booking.
 revealExpedition(c,expedition(c,{level:19}))
 const ctx={expedition:expedition(c)}
 assert.deepEqual(ctx.expedition.enemy,[16,21])
 const edge=Math.ceil(59*width/100)
 for(const roll of [edge-1,edge]){
  const b=encounter(c,ctx)
  verify(c,b,ctx)
  const u=active(b),v=b.units.find(x=>x.wild&&x.id===16),m=itemMove('Poké Ball')
  assert.deepEqual([u.id,v.level,v.max,b.weather],[25,20,124,'Clear'])
  // Keep actual map, group and stats. Stage only the remaining HP and
  // the two adjacent random numbers on opposite sides of the cutoff.
  v.hp=51
  assert.equal(move(b,37),true)
  assert.equal(captureOdds(b,u,v,m),59,'Route 1 half-point')
  assert.equal(catchGuide(b,u,v,m).points,58.5)
  const t=b.tiles[v.i],p=preview(b,u,m,t)
  const ui=aimHUD({b,skill:m,optionsInRange:[v],points:new Map([[v.uid,t.i]]),target:t.i},t,p)
  assert.ok(ui.includes('Throw · 59%'),'wrong confirmation')
  checkThrow(b,u,v,m,59,roll,'Route 1 Pidgey')
 }
})

// Species-specific base rates in the 2.1 release (20590e2). This table
// cannot be rebuilt at test time from the roster or from captureOdds.
const rates={
 25:[36,143],30:[113],35:[132],
 45:[12,15,18,31,34,45,62,68,71,76,83,85,94,95,103,108,114,115,122,123,124,125,126,127,128,130,131,147,148,149],
 50:[51,65],60:[73,78,82,91,99,101,110,112,119,121],
 75:[26,38,47,49,55,57,59,80,87,89,97,105,117],90:[22,24,28,42,53,67,93,102],
 100:[64],120:[11,14,17,30,33,44,61,70,75,111],127:[20],150:[35],170:[39],180:[66],
 190:[25,37,46,48,54,56,58,72,77,79,81,84,86,88,90,92,96,100,104,109],
 200:[63],225:[98,116,118,120],235:[29,32],255:[10,13,16,19,21,23,27,41,43,50,52,60,69,74,129]
}
const rate=Object.fromEntries(Object.entries(rates).flatMap(([k,g])=>g.map(id=>[id,Number(k)])))
const names=['Poké Ball','Great Ball','Ultra Ball','Quick Ball','Net Ball','Dusk Ball','Timer Ball','Master Ball','Premier Ball']
const moves=names.map(itemMove)
const timerByRound=[0,0,0,0,0,5,10,15,20,25,30,35,40,45,50,50]
function points(id,dark,round){
 const net=dex[id].types.some(t=>t==='Bug'||t==='Water')
 return [0,13,26,round===1?42:0,net?42:0,dark?42:0,timerByRound[round-1],100,0]
}
function odds(id,max,hp){
 const denom=255*max
 return Math.floor((2*(22*rate[id]*max+62*255*(max-hp))+denom)/(2*denom))
}
const chance=(raw,extra)=>extra===100?100:Math.max(5,Math.min(99,raw+extra))
function fixture(id,level=20){
 const bag=Object.fromEntries(names.map(k=>[k,2]))
 return field({wild:true,mode:'Expedition',enemy:[createMon(id,level,0),id===35?10:35],level,bag})
}
test('Every ordinary resident at every level and live HP has the correct first-round chance with all nine balls',()=>{
 assert.deepEqual(Object.values(rates).flat().sort((a,b)=>a-b),wildIds)
 assert.deepEqual(balls,names)
 let trials=0
 for(const id of wildIds){
  assert.equal(species[id].catchRate,rate[id],'release capture rate '+id)
  const bonus=points(id,false,1)
  for(let level=1;level<=55;level++){
   const {b,u,v}=fixture(id,level)
   const max=fighter(id,level).max
   assert.equal(v.max,max,'zero-IV max HP '+id+' L'+level)
   for(let hp=1;hp<=max;hp++){
    v.hp=hp
    const expected=odds(id,max,hp)
    for(let i=0;i<9;i++){
     const want=chance(expected,bonus[i]),actual=captureOdds(b,u,v,moves[i])
     if(want!==actual)assert.equal(actual,want,id+' L'+level+' HP '+hp+'/'+max+' '+names[i])
     trials++
    }
   }
  }
 }
 assert.equal(trials,9759618)
})
test('All residents and all nine balls test live throws on the last successful and first unsuccessful roll',()=>{
 let trials=0
 for(const id of wildIds)for(const [i,name] of names.entries()){
  const max=fighter(id,20).max,hp=Math.floor(max/2)
  const expected=chance(odds(id,max,hp),points(id,false,1)[i])
  const edge=Math.ceil(width*expected/100)
  for(const roll of expected===100?[0,width-1]:[edge-1,edge]){
   const {b,u,v,observer}=fixture(id)
   observer.at=1
   v.hp=hp
   checkThrow(b,u,v,moves[i],expected,roll,'species '+id+' '+name)
   trials++
  }
 }
 assert.equal(trials,2232)
})
test('Time, habitat, weather and condition bonuses use the correct thresholds, with no bonus stacking for two ailments',()=>{
 for(const id of wildIds){
  const {b,u,v}=fixture(id)
  v.hp=Math.floor(v.max*3/4)
  const base=odds(id,v.max,v.hp),t=b.tiles[v.i]
  for(const sky of skies)for(const dark of [false,true])for(let round=1;round<=timerByRound.length;round++){
   Object.assign(b,{night:dark,weather:sky,round})
   const weather=sky==='Rain'||sky==='Snow'?5:0
   const bonus=points(id,dark,round),available=ballChoices(b,u,v)
   assert.deepEqual(available.map(x=>x.name).sort(),names.toSorted())
   for(const [i,m] of moves.entries()){
    const choice=available.find(r=>r.name===m.name)
    const expected=chance(base+weather,bonus[i])
    assert.equal(choice.chance,expected,id+' '+sky+' round '+round+' '+m.name)
    assert.equal(choice.bonus,bonus[i]===100?0:bonus[i],m.name+' bonus')
   }
  }
  for(const sky of ['Clear','Rain'])for(const kind of ['grass','water','marsh','cloud','burn']){
   b.weather=sky
   Object.assign(t,{kind:['cloud','burn'].includes(kind)?'grass':kind,burn:Number(kind==='burn'),cloud:Number(kind==='cloud')})
   const fieldName=sky==='Rain'?'Rain':kind==='cloud'?'Poison cloud':kind==='burn'?'Burning ground':
    kind!=='grass'&&dex[id].mode!=='swim'?'Wet ground':''
   for(const slow of [-1,0,1])for(const ailment of ['','sleep','poison'])for(const charm of [true,false])for(const shiny of [true,false]){
    v.stages={speed:slow}
    v.status=ailment?{[ailment]:2}:{}
    v.luminous=shiny
    u.held=charm?'Catching Charm':''
    const assisted=slow===-1||!!ailment
    const extra=(fieldName?5:0)+(assisted?16:0)+(charm?12:0)-(shiny?6:0)
    const guide=catchGuide(b,u,v,moves[0])
    assert.equal(guide.field,fieldName,id+' '+kind+' '+sky+' field')
    assert.equal(guide.chance,chance(base,extra),id+' '+kind+' '+sky+' '+slow+' '+ailment+' charm '+charm+' shiny '+shiny)
    assert.equal(guide.last,chance(odds(id,v.max,1),extra),'one HP prediction')
    assert.equal(guide.withAilment,assisted?null:chance(base,extra+16),'ailment prediction')
   }
  }
 }
})
