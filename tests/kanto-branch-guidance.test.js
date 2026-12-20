import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {enterLeague} from '../src/kanto/league.js'
import {fresh,viridian,visit,clear,helper,rocketRoute,save,eight} from './kanto-path.mjs'
import {newCampaign,contract,encounter,need,skipLesson,claimPartner} from '../src/campaign.js'
import {journalScreens} from '../src/kanto/journal-ui.js'
import {restoreSave} from '../src/saves.js'
import {catalogByKey as catalog,contextOf,passes} from '../src/story.js'
import {species,ids,getLearn} from '../src/roster.js'
import {adviceFor} from '../src/kanto/advice.js'
import {fieldTask,battleQuest,turnTip} from '../src/kanto/battle-advice.js'
import {fieldNote} from '../src/kanto/wild-words.js'
import {missionAt} from '../src/kanto/progress.js'
import {helperNote,missingMove,questGuide,questTitle} from '../src/kanto/mission-guide.js'
import {access} from '../src/kanto/travel.js'
import {compatible,teachers,fieldExamples} from '../src/traversal.js'
import {landmarks} from '../src/kanto/atlas.js'
import {taskRules} from '../src/task-rules.js'
import {callInfo} from '../src/community/contacts.js'
import {teamNow} from '../src/community/team-call.js'
import {roundLimit} from '../src/objectives.js'
import {collectionLimit} from '../src/capacity.js'
import {switchPlan,goalTitle,beaconGuard,move} from '../src/combat.js'

const cheap={check:false}
const plain=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
const full=c=>({...c,box:Array(collectionLimit).fill(c.box[0])})

test('Short missions use the real exit deadline everywhere. A legacy field or mystery objective does not invent a task',()=>{
 for(const limit of [1,2,4,5,18]){
  const {b}=field({objective:'escape'})
  b.community={limit}
  const n=Math.min(5,limit),plan=taskRules(b)
  assert.equal(roundLimit(b),n)
  assert.match(questTitle(viridian(),b),new RegExp('round '+n+'$'))
  assert.match(goalTitle(b),new RegExp('round '+n+'$'))
  assert.match(plan.action,new RegExp('round '+(n===5?'five':n)+'[.]'))
  assert.match(fieldTask(b).progress,new RegExp('of '+n+'$'))
  assert.match(plan.tip,n===1?/shortest safe path/:/one column/)
 }
 const {b}=field({objective:'guard'})
 assert.equal(b.fieldLimit,0)
 assert.equal(beaconGuard(b),undefined)
 assert.doesNotMatch(taskRules(b).tip,/shield|halve/)
 assert.match(taskRules({...b,fieldLimit:2}).tip,/shield.*halve/)
 const unknown={...b,objective:'unknown'}
 assert.deepEqual(taskRules(unknown),{action:'',tip:'',loss:''})
 const info=callInfo(viridian(1),3,{b:unknown})
 assert.ok(info.questions.some(([_,a])=>a===turnTip(unknown)))
 for(const [q,a] of info.questions)assert.ok(q&&a.trim()&&!/undefined|NaN/.test(a))
})

test('A moved Pokémon, a trapped Pokémon and a legal low-energy switch get different advice. No battle is inferred from a stray context',()=>{
 const c=viridian(25),f=field({team:[25,19,7],enemy:[1],fieldLimit:2})
 const {u,b,observer}=f
 assert.equal(battleQuest(b),undefined)
 assert.equal(battleQuest(b,{}),undefined)
 assert.equal(battleQuest(b,{main:0}),catalog.duel)
 assert.equal(battleQuest(b,{main:0,kind:'sandbox'}),undefined)
 const advice=()=>adviceFor(c,'Tactics',f).text
 u.energy=1
 assert.equal(switchPlan(b,u,observer).reason,'')
 assert.match(advice(),/Recall Pikachu.*Switching takes a turn/)
 u.status.bind=2
 assert.ok(switchPlan(b,u,observer).reason)
 assert.doesNotMatch(advice(),/Recall Pikachu/)
 delete u.status.bind
 assert.ok(move(b,59))
 assert.equal(u.moved,true)
 assert.doesNotMatch(advice(),/Recall Pikachu/)
 u.energy=4
 assert.match(advice(),/Pikachu has moved/)
})

test('Oak and Joy account for sleep, remaining health, Ditto’s one move and the whole party fainting',()=>{
 const c=viridian(25)
 helper(c,1);helper(c,132)
 const [pika,bulba,ditto]=c.box
 const types=()=>adviceFor(c,'Types',{id:7}).text
 assert.match(types(),/Pikachu/)
 pika.fieldAilments={sleep:1}
 assert.doesNotMatch(types(),/Pikachu/)
 assert.match(types(),/Bulbasaur/)
 delete pika.fieldAilments
 pika.condition=.6;bulba.condition=.2
 assert.equal(teamNow(c).hurt.m,bulba)
 assert.equal(getLearn(ditto).length,1)
 assert.match(adviceFor(c,'Moves',{id:132}).text,/1 move\. Transform/)
 pika.condition=bulba.condition=ditto.condition=0
 assert.equal(adviceFor(c,'Types').species,25)
 assert.doesNotMatch(types(),/try (Pikachu|Bulbasaur)/)
 const small=viridian(1)
 const packed=full(small)
 packed.box=[small.box[0],...Array(collectionLimit-1).fill({...pika,condition:0})]
 const response=callInfo(packed,1).questions.flat().join(' ')
 assert.match(response,/PC is full.*heal/i)
 assert.doesNotMatch(response,/catch another/)
})

test('Oak names the field Pokémon, teaches real level and item evolutions and distinguishes a PC helper from learning a move',()=>{
 const c=viridian(7)
 assert.deepEqual(new Set(ids.flatMap(id=>species[id].evolutions.map(e=>e[1]))),new Set(['Level','Item']))
 for(const id of ids){
  const words=adviceFor(c,'Evolution',{id}).text
  for(const [to,method,v] of species[id].evolutions){
   assert.ok(words.includes(species[to].name))
   assert.ok(words.includes(method==='Level'?'Lv. '+v:v),id+' '+words)
  }
  assert.doesNotMatch(words,/at night|earn \d+ Badges for/i)
 }
 // The neutral type fallback is for custom combatants, never an invented
 // weakness on a roster species. Exercise it with a typeless test opponent.
 const f=field({team:[7],enemy:[19]})
 f.v.types=[]
 const neutral=adviceFor(c,'Types',f)
 assert.match(neutral.text,/Rattata has no type weakness/)
 assert.doesNotMatch(neutral.text,/ is weak to /)
 const raw=newCampaign(43)
 assert.equal(adviceFor(raw,'Tracking',{id:133}).q.key,'eevee0')
 assert.doesNotMatch(adviceFor(raw,'Evolution').text,/undefined|NaN/)
})

test('Every field technique names its source and PC helper, with an abbreviated Journal row and no action for an invalid key',()=>{
 for(const [tech,move] of Object.entries(passes)){
  const c=viridian(1),job=catalog[teachers[tech]]
  const display=()=>plain(helperNote(c,tech,true))
  assert.ok(display().includes(job.title))
  assert.ok(display().includes(landmarks[job.place].name))
  const id=fieldExamples[tech]
  const index=helper(c,id)
  c.order=[0]
  if(compatible(c,tech)===c.box[0]){
   // Put the original helper in the PC and use a member without this technique.
   const other=ids.find(n=>!compatible({box:[{id:n}],order:[0]},tech))
   const lead=helper(c,other)
   c.order=[lead]
  }
  const ready=compatible(c,tech)
  assert.ok(ready&&(ready===c.box[index]||ready===c.box[0]))
  c.techniques.push(tech)
  assert.ok(display().includes(species[ready.id].name+' (PC)'))
  assert.ok(display().includes(move))
  assert.doesNotMatch(display(),/Finish “/)
  assert.match(display(),/No battle move slot/)
  assert.doesNotMatch(plain(helperNote(c,tech,true,true)),/No battle move slot/)
 }
 assert.equal(helperNote(viridian(1),'unearned'), '')
})

test('Indigo requirements progress from Badges to Strength to the Hiker. Cleared islands still require Surf to get there',()=>{
 const c=viridian(7)
 assert.equal(missingMove(c,landmarks.indigo),'')
 for(let n=0;n<7;n++)for(const name of ['coach','gym'])clear(c,name+n,cheap)
 for(const key of [...rocketRoute,'coach7','gym7'])clear(c,key,cheap)
 assert.match(access(c,'indigo'),/Strength/)
 assert.equal(missingMove(c,landmarks.indigo),'strength')
 clear(c,'boulder',cheap)
 helper(c,74)
 assert.match(access(c,'indigo'),/Hiker/)
 visit(c,'victory')
 assert.equal(missingMove(c,landmarks.indigo),'')
 clear(c,'gate',cheap);clear(c,'summit',cheap)
 assert.equal(missingMove(c,landmarks.indigo),'')
 assert.equal(access(c,'indigo'),'')
 clear(c,'warden',cheap)
 visit(c,'seafoam')
 assert.ok(c.opened.includes('seafoam'))
 assert.equal(missingMove(c,landmarks.seafoam),'')
 // Lose the only Surf helper after the Strength puzzle was solved.
 const noSwimmer=viridian(1)
 noSwimmer.opened=[...c.opened];noSwimmer.techniques=[...c.techniques]
 assert.match(access(noSwimmer,'seafoam'),/Find a partner for Surf/)
 assert.equal(missingMove(noSwimmer,landmarks.seafoam),'swim')
})

test('Capture task labels use the chosen Route 1 trail. Full PC warnings distinguish mandatory gifts from optional catches',()=>{
 for(const pick of [19,69]){
  const c=fresh(25)
  assert.ok(skipLesson(c,'duel'));assert.ok(skipLesson(c,'catch'))
  c.grassPick=pick
  const ctx=contextOf(catalog.catch2),q=contract(c,ctx),b=encounter(c,ctx)
  assert.equal(questTitle(c,q),'Catch '+species[pick].name)
  assert.equal(questTitle(c,b),'Catch '+species[pick].name)
  assert.ok(fieldTask(b).next.includes(species[pick].name))
  assert.equal(questTitle(c,{objective:'capture',enemy:[]}),'Catch the marked Pokémon')
 }
 const c=full(viridian(7))
 const q=missionAt(c,catalog.eevee0)
 assert.match(need(c,q),/PC Storage/)
 assert.match(plain(questGuide(c,q)),/Make room in PC Storage before you start/)
 const wild={key:'flute',objective:'defeat',place:'r12',wild:true,enemy:[143]}
 assert.match(plain(questGuide(c,wild)),/Defeat Snorlax.*full/)
 assert.doesNotMatch(plain(questGuide(c,wild)),/before you start/)
})

test('A wild request keeps its own story. An empty Bag or full PC never promises a possible capture',()=>{
 const c=viridian(7),{b}=field({wild:true,mode:'Request'})
 b.desc='My receiver picked up three heartbeats near the roof aerial.'
 assert.equal(fieldNote(b,c),b.desc)
 b.mode='Expedition';b.desc='Catch new partners or clear the field.'
 assert.equal(fieldNote(b,c),b.desc)
 b.bag={}
 assert.equal(fieldNote(b,c),'')
 assert.match(taskRules(b).action,/Defeat all the wild/)
 b.bag={'Poké Ball':1};b.catchLimit=0
 assert.equal(fieldNote(b,c),'')
 assert.match(taskRules(b).tip,/PC is full/)
})

test('A pending reward is a choice. Oak and the reward screen agree with the actual remaining work after reloading',()=>{
 const screen=c=>{
  let body
  journalScreens.choice.call({c,dialog(_page,_title,text){body=plain(text)}})
  return body
 }
 for(const [key,next] of [['spar','spar2'],['fossilLab','fossilB']]){
  const c=viridian(7),q=catalog[key]
  if(key==='fossilLab')clear(c,'fossils',cheap)
  for(let count=0;count<=3;count++){
   const state=structuredClone(c)
   clear(state,key,{...cheap,hold:true})
   const wording=screen(state),other=catalog[next]
   assert.doesNotMatch(wording,/undefined|NaN|1 Badges|1 requests/)
   assert.ok(wording.includes(other.title))
   assert.doesNotMatch(wording,/One more round|to Fighting Dojo/)
   if(key==='spar')assert.match(wording,/Hitmonlee.*Hitmonchan.*Who goes with you first/)
   if(count<3)assert.match(wording,key==='spar'?/at the Fighting Dojo to recruit/:/at Cinnabar Lab to restore/)
   if(count===3){
    assert.match(wording,/here|ready/)
    assert.doesNotMatch(wording,/more Badge|complete .*requests|Return to/i)
   }else assert.ok(wording.includes((3-count)+' more '+(key==='spar'?'Badge':'request')),wording)
   for(const pick of q.pick){
    const {c:later}=restoreSave(JSON.parse(JSON.stringify(save(state))))
    assert.equal(screen(later),wording)
    const ask=id=>adviceFor(later,'Tracking',{id})
    const first=ask(pick)
    assert.ok(first.text.includes('Choose '+species[pick].name))
    assert.doesNotMatch(first.text,/Complete|earned|Look for/)
    assert.equal(first.q,undefined)
    assert.match(adviceFor(full(later),'Tracking',{id:pick}).text,/PC Storage/)
    assert.ok(claimPartner(later,key,pick))
    assert.equal(claimPartner(later,key,pick),false)
    assert.match(ask(pick).text,/already earned/)
    const remaining=ask(q.pick.find(id=>id!==pick))
    assert.ok(remaining.text.includes(other.title))
    if(count===3)assert.equal(remaining.q.key,next)
   }
   if(count<3){
    if(key==='spar')for(const prefix of ['coach','gym'])clear(c,prefix+count,cheap)
    else clear(c,'pewter'+count,cheap)
   }
  }
 }
})

test('The real meadow choice and locked Badge goal have different next steps from an open mission',()=>{
 for(const pick of [19,69]){
  const c=fresh(25)
  for(const k of ['duel','catch'])assert.ok(skipLesson(c,k))
  assert.match(adviceFor(c).text,/Pick a trail/)
  c.grassPick=pick
  const tip=adviceFor(c).text
  assert.ok(tip.includes('You chose '+species[pick].name))
  assert.match(tip,/Poké Ball/)
 }
 const c=viridian(25)
 c.focus='gym7'
 const info=callInfo(c,0)
 assert.match(info.text,/earn Badges/)
 assert.equal(info.place,undefined,'do not turn an unrelated research job into a route to the final Badge')
})

test('The eighth Badge, a pinned side trip, and unpinned Indigo directions remain distinct',()=>{
 const c=viridian(25)
 for(let n=0;n<7;n++)for(const k of ['coach','gym'])clear(c,k+n,cheap)
 for(const k of [...rocketRoute,'coach7','gym7'])clear(c,k,cheap)
 c.trainer.name=''
 assert.match(callInfo(c,0).questions.flat().join(' '),/Eight Badges!.*Trainer!.*Strength.*Fuchsia City/)
 for(const k of ['boulder','gate','summit'])clear(c,k,cheap)
 c.focus='warden'
 assert.equal(adviceFor(c,'Journey').q.place,'safari')
 assert.equal(callInfo(c,0).place,'safari')
 delete c.focus
 assert.equal(adviceFor(c,'Journey').place,'indigo')
})

test('A legendary in battle is a defeat objective. Finished and not-yet-started fields never offer an action',()=>{
 const c=viridian(25),{b}=field({enemy:[145,81],objective:'boss'})
 const tip=adviceFor(c,'Tracking',{b,id:145}).text
 assert.match(tip,/Defeat Zapdos/)
 assert.doesNotMatch(tip,/throw|recruit|Ball|catch/i)
 assert.equal(adviceFor(c,'Journey',{b:{}}).text,'Check the turn order before choosing a move.')
 for(const outcome of ['loss','win']){
  b.end=outcome
  for(const name of ['Rin','']){
   c.trainer.name=name
   for(const topic of ['Tracking','Moves','Tactics'])assert.ok(adviceFor(c,topic,{b}).text.includes('battle results, '+(name||'Trainer')+'.'))
  }
 }
})

test('Wild tasks stop promising catches when out of balls or PC space and still distinguish Snorlax',()=>{
 const c=viridian(7)
 for(const q of [catalog.flute,{wild:true,objective:'defeat'}]){
  const foe=q.key?'Snorlax':'all wild Pokémon'
  assert.equal(questTitle({...c,bag:{}},q),'Defeat '+foe)
  assert.equal(questTitle(full(c),q),'Defeat '+foe)
  assert.match(questTitle(c,q),/^Catch or defeat/)
 }
})

test('After choosing Rescue a capped Research request describes the permanent limit rather than promising a promotion',()=>{
 const c=viridian(25)
 for(const k of rocketRoute)clear(c,k,{...cheap,group:'Rescue'})
 visit(c,'viridian')
 c.bond.Research=39
 const tip=adviceFor(c,'Research')
 assert.equal(tip.q.org,'Research')
 assert.match(tip.text,/highest available Research rank/)
 assert.doesNotMatch(tip.text,/need \d+ more/)
})

test('Oak only offers the Move Reminder when it can be used, and warns about a False Swipe-only attacker',()=>{
 const c=viridian(1),m=c.box[0]
 m.moves=['Synthesis','False Swipe']
 const ask=c=>adviceFor(c,'Moves',{id:1}).text
 assert.match(ask(c),/False Swipe.*1 HP.*Move Reminder.*Vine Whip/)
 m.moves=['Synthesis']
 assert.match(ask(c),/Move Reminder.*Vine Whip/)
 const d=eight(viridian(1),cheap)
 d.box[0].moves=['Synthesis']
 assert.ok(enterLeague(d))
 assert.match(ask(d),/teammate ready to attack/)
 assert.doesNotMatch(ask(d),/Move Reminder|Equip up/)
})
