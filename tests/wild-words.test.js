import assert from 'node:assert/strict'
import test from 'node:test'
import {viridian,verify,save} from './kanto-path.mjs'
import {fieldParty,postgame} from './kanto-fixtures.mjs'
import {plainFight} from './combat-fixture.mjs'
import {prepareExpedition,revealExpedition,expedition,encounter} from '../src/campaign.js'
import {itemMove,act} from '../src/combat.js'
import {collectionLimit} from '../src/capacity.js'
import {restoreSave} from '../src/saves.js'
import {briefLine,setupLine,fieldNote} from '../src/kanto/wild-words.js'
import {questGuide} from '../src/kanto/mission-guide.js'
import {discoveries,harborSpecies} from '../src/kanto/discoveries.js'
import {emptyBag} from '../src/hunt-ui.js'
import {captureMoment,catchWatch} from '../src/catch-feedback.js'
import {species} from '../src/roster.js'
import {missionContent} from '../src/ui.js'

const action=/then use Catch|then throw|cover your throws|try a ball|try a net ball|weaken it|catch or defeat/i
const one=(c,q)=>[briefLine(c,q),setupLine(c,q),questGuide(c,q,true),emptyBag(c,q,true)].join(' ')

test('Stock, emergency loans, Research loans, and PC capacity determine advice before and during the first Viridian hunt',()=>{
 for(const starter of [1,4,7,25])for(const kind of ['none','bought','emergency','loan','full','both']){
  const c=viridian(starter,7160)
  c.bag={}
  if(kind==='loan')c.bond.Research=3
  if(kind==='emergency')c.coins=0
  if(kind==='bought'||kind==='full')c.bag={'Poké Ball':1}
  const full=kind==='full'||kind==='both',can=!full&&kind!=='none'
  if(full)while(c.box.length<collectionLimit)c.box.push({...c.box[0]})
  c.trail=prepareExpedition(c).enemy[0]
  const q=prepareExpedition(c)
  const snap=JSON.stringify([c,q])
  const text=one(c,q)
  if(!can)assert.doesNotMatch(q.details+q.setup,action)
  else assert.match(q.details,/then use Catch/)
  assert.match(text,/move and attack right away/)
  assert.ok(text.includes('You found '+species[c.trail].name+'!'))
  if(can)assert.match(text,/then use Catch.*weaken it, then throw/)
  else{
   assert.doesNotMatch(text,action)
   assert.match(text,/Defeat all the wild Pokémon/)
  }
  assert.equal(text.includes('PC Storage is full'),full)
  assert.equal(text.includes('No Poké Balls left'),kind==='none'||kind==='both')
  assert.equal(JSON.stringify([c,q]),snap)
  revealExpedition(c,q)
  const ctx={expedition:expedition(c)},b=encounter(c,ctx)
  const v=b.units.find(u=>u.uid===b.trailUid)
  assert.equal(v.id,c.trail)
  const mission=missionContent(b,null,c)
  assert.doesNotMatch(mission,/then use Catch|before trying to catch|Poké Mart/i)
  assert.match(mission,/Tracking /)
  if(!can)assert.doesNotMatch(mission,action)
  const res=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.ok(res)
  assert.equal(missionContent(res.b,null,res.c),mission)
  verify(c,b,ctx)
 }
})

test('Stock changes update the visible clue even if the expedition copy was written before shopping',()=>{
 const c=fieldParty(7160)
 c.trail=prepareExpedition(c).enemy[0]
 const q=prepareExpedition(c)
 assert.match(briefLine(c,q),/then use Catch/)
 c.bag={}
 assert.match(briefLine(c,q),/Poké Mart/)
 assert.doesNotMatch(setupLine(c,q),action)
 c.bag['Poké Ball']=2
 assert.match(briefLine(c,q),/then use Catch/)
 assert.match(setupLine(c,q),/then throw/)
 assert.equal(briefLine(c,{talk:[[8,'Hello!']]}),'Hello!')
 assert.equal(briefLine(c,{}),'')
 assert.equal(setupLine(c,{setup:'Ready'}),'Ready')
})

test('An optional survey cannot promise a species missing from this group or tell players to damage a full-HP catch',()=>{
 const c=postgame(351);c.bond.Research=0
 for(const [key,target,other] of [['buoy',harborSpecies(c),19],['pool',7,1],['lantern',41,74],['bugs',10,25],['chime',92,104],['quick',25,10],['quiet',25,10],['relay',25,7],['echo',1,7]]){
  const d=discoveries[key]
  const q={place:d.place,enemy:[other],setup:d.title+' · '+d.goal,wild:true}
  const tip=setupLine(c,q)
  assert.match(tip,/^Optional · /)
  if(['bugs','pool','buoy','chime'].includes(key))assert.match(tip,/in this group/)
  if(key==='relay'){
   assert.match(tip,/miners’ passage at Mt. Moon/)
   c.discoveries=['shaft']
  }
  q.enemy=[target]
  assert.ok(setupLine(c,q).includes(d.goal))
  if(key!=='chime'&&!['echo','relay'].includes(key)){
   const unavailable=setupLine({...c,bag:{}},q)
   assert.match(unavailable,/come back/)
   assert.doesNotMatch(unavailable,/Catch a /i)
  }
 }
 const q={...prepareExpedition(c),wild:true,place:'reserve',trail:25,enemy:[25],netLoan:2}
 const withLoan={...c,bag:{}}
 assert.match(briefLine(withLoan,q),/Net Ball.*all its HP/)
 assert.doesNotMatch(briefLine(withLoan,q),/weaken/i)
 assert.match(briefLine({...withLoan,observations:['quiet']},q),/then use Catch/)
 assert.equal(setupLine(c,{wild:true,setup:'Listen for thunder.'}),'Listen for thunder.')
})

test('Live warnings respect actual supplies, capture permission, HP, the target leaving, and remaining hazards',()=>{
 const {b,v}=plainFight({wild:true})
 Object.assign(b,{mode:'Expedition',trailUid:v.uid,place:'reserve'})
 const c=fieldParty(47),app={b,c}
 b.bag={'Net Ball':1}
 assert.match(fieldNote(b,c),/Net Ball/)
 v.hp--
 assert.match(fieldNote(b,c),/Tracking/)
 b.desc='Tracking the lead. This hunt counts toward Pikachu on victory.'
 assert.equal(fieldNote(b,c),b.desc)
 for(const [key,name] of Object.entries({burn:'Burn',poison:'Poison',toxic:'Toxic',bind:'Trapped',seed:'Leech Seed'})){
  v.status={[key]:2}
  const copy=structuredClone(b)
  assert.ok(catchWatch(app).lines[0].includes(name))
  assert.deepEqual(b,copy)
 }
 v.passive='Magic Guard';assert.equal(catchWatch(app),undefined)
 v.passive='Dry Skin';b.weather='Sun';v.status={}
 assert.match(catchWatch(app).lines[0],/Dry Skin in sunlight.*Try a ball/)
 v.held='Utility Umbrella';assert.equal(catchWatch(app),undefined)
 v.held='';b.bag={}
 assert.match(catchWatch(app).lines[0],/out of Poké Balls/)
 b.catchLimit=0
 assert.match(catchWatch(app).lines[0],/no room/)
 assert.doesNotMatch(missionContent(b,catchWatch(app),c),action)
 b.trailUid=null
 b.desc='No Pikachu in this group. Win here to follow its trail.'
 assert.equal(fieldNote(b,c),b.desc)
 b.desc='Catch new partners or clear the field.'
 assert.equal(fieldNote(b,c),'')
 b.trailUid=v.uid;v.hp=0
 assert.match(fieldNote(b,c),/fainted/)
 b.captured=[v.uid]
 assert.match(fieldNote(b,c),/caught .*Run/)
})

test('A successful capture in a story encounter or request uses the same new entry cue as an expedition. Practice stays separate',()=>{
 for(const ctx of [{main:6},{side:3},{side:3,replay:true},{practice:true}]){
  const {b,v}=plainFight({wild:true,enemy:[143,25]})
  b.bag={'Master Ball':1}
  const before=structuredClone(b)
  assert.ok(act(b,itemMove('Master Ball'),v.i))
  assert.ok(b.captured.includes(v.uid))
  const event=b.events.find(e=>e.target===v.uid&&e.success)
  assert.ok(event)
  const c={caught:[25]}
  const msg=captureMoment({b,c,ctx},before,event)
  assert.equal(msg.kind,ctx.replay||ctx.practice?'caught':'new')
  c.caught.push(v.id)
  assert.equal(captureMoment({b,c,ctx},before,event).kind,'caught')
 }
})
