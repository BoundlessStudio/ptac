// Exercise the actual intro, journal, decision and League result renderers.
// Progression fixtures settle the fight. kanto-sweep plays the real battles.
import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogByKey,contextOf,storyline,requests,cast,complete} from '../src/story.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {battledInPallet,closingLine} from '../src/kanto/plot.js'
import {replayLesson} from '../src/kanto/oak.js'
import {enterLeague,leagueContext} from '../src/kanto/league.js'
import {missionAt,leagueEncounter} from '../src/kanto/progress.js'
import {callInfo} from '../src/community/contacts.js'
import {invitationLine,talkWith} from '../src/community/conversation.js'
import {encounter,settle,skipLesson,decide,contract} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {fresh,viridian,visit,save,clear,clearBattle,rocketRoute,eight,allContent} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {species} from '../src/roster.js'
import {recallMove} from '../src/move-reminder.js'

globalThis.__HOSTED__=true
const {screens}=await import('../src/screens.js')
delete globalThis.__HOSTED__
const clone=x=>JSON.parse(JSON.stringify(x))
const reload=(...args)=>restoreSave(clone(save(...args)))
const appFor=c=>({...screens,c,settings:{},stage:{frameScene(){}},audio:{setScene(){}},save(){},
 modal:{querySelector(){return {}}},
 dialog(page,title,html,opts){this.page=page;this.title=title;this.html=html;this.opts=opts}})
const starters=[1,4,7,25]
for(const id of starters)test('Pallet · live, reloaded and rehearsed moves belong to the speakers · '+id,()=>{
 const c=fresh(id),ctx={...contextOf(catalogByKey.duel),intro:true}
 const b=encounter(c,ctx)
 const trained=replayLesson(viridian(id),'duel')
 for(const data of [{b,ctx,c},reload(c,b,ctx),{...trained,c:viridian(id)}]){
  const app=Object.assign(appFor(data.c),{b:data.b,ctx:data.ctx})
  app.intro()
  const {lines}=app.script,[friend,rival]=data.b.units
  assert.deepEqual(lines.map(x=>x[0]),[1,0])
  assert.equal(lines.length,2)
  assert.ok([friend.name,rival.name].every(name=>lines[0][1].includes(name)))
  app.intro()
  app.conversation(lines,'enterBattle',app.title,1)
  assert.equal(app.ctx.dialogStep,1)
  assert.ok(app.html.includes(friend.moves[0])&&app.html.includes(rival.moves[0]))
  assert.match(app.html,/half HP/)
  assert.match(app.html,/one move each.*usual moves/i)
  if(id===25){
   assert.match(app.html,/Iron Tail with Pikachu.*Eevee will use Tackle/)
   assert.doesNotMatch(app.html,/both use Tackle/)
  }else assert.match(app.html,/both use Tackle/)
 }
})
test('Oak names the move set aside for catching practice, including one just learned, and the switch lesson restores it',()=>{
 for(const id of starters){
  const c=fresh(id),app=appFor(c)
  clear(c,'duel')
  for(const key of ['catch','catch2']){
   if(key==='catch2'&&id===25){
    c.box[0]=recallMove(c.box[0],3,'Trailblaze')
    assert.equal(c.box[0].moves[3],'Trailblaze')
    c.grassPick=69
   }
   const saved=c.box[0].moves.slice()
   app.introduction()
   assert.ok(app.html.includes(saved[3]))
   assert.match(app.html,/False Swipe.*back/)
   const {b}=clear(c,key)
   assert.ok(b.units[0].moves.includes('False Swipe')&&!b.units[0].moves.includes(saved[3]))
   assert.deepEqual(c.box[0].moves,saved)
  }
  app.introduction()
  assert.doesNotMatch(app.html,/False Swipe/)
  const b=encounter(c,contextOf(catalogByKey.relay))
  assert.deepEqual(b.units[0].moves,c.box[0].moves)
 }
 const c=fresh(4)
 clear(c,'duel')
 c.box[0]=recallMove(c.box[0],3,'False Swipe')
 const app=appFor(c)
 app.introduction()
 assert.doesNotMatch(app.html,/comes back/)
})
test('The rival recalls played duels even after losing. Skips and practice cannot create a shared battle',()=>{
 for(const id of starters)for(const result of ['skip','loss','win']){
  const c=fresh(id),played=result!=='skip'
  if(played)clear(c,'duel',{loss:result==='loss'})
  else assert.ok(skipLesson(c,'duel'))
  for(const key of ['catch','catch2','relay'])assert.ok(skipLesson(c,key))
  const stored=clone(c),practice=replayLesson(c,'duel')
  practice.b.end='win'
  settle(c,practice.b,practice.ctx)
  assert.deepEqual(clone(c),stored)
  assert.equal(battledInPallet(reload(c).c),played)
  const route=missionAt(c,catalogByKey.west)
  const early=[callInfo(c,1).text,talkWith(c,1),...fieldLines(route,c).map(x=>x[1])].join(' ')
  assert.equal(/another try|first match in Pallet/.test(early),played,early)
  const later=clone(c)
  for(const gym of [6,0,3,2,5,4,1]){
   clear(later,'coach'+gym,{check:false})
   clear(later,'gym'+gym,{check:false})
   const west=missionAt(later,catalogByKey.west)
   const scene=fieldLines(west,later)[0][1]
   assert.ok(scene.includes(species[west.enemy.at(-1)].name))
   assert.equal(scene.includes('Oak was watching'),played)
   assert.equal(scene.includes('first match'),!played)
  }
  const finish={...c,league:{n:4,rematch:false}}
  const final=leagueEncounter(finish),summit=missionAt(c,catalogByKey.summit)
  const last=[final.details,fieldLines(final,finish)[0][1],invitationLine(c,summit,1)].join(' ')
  assert.equal(last.includes('Oak’s yard'),played,last)
  assert.equal(last.includes('first battle back in Pallet'),played)
  assert.equal(last.includes('first match in Pallet'),played)
  assert.ok(last.includes(species[final.enemy.at(-1)].name))
  if(!played)assert.match(last,/Victory Road/)
 }
})
test('Journal uses the same closing speaker and line after every mission, across all 122 records',()=>{
 const c=allContent(postgame(),{check:false})
 const app=appFor(c),handoff={bridge:3,raid:3,executive:3,signal:3,ambush:3,takeover:12}
 const before=clone(c)
 for(const q of [...storyline,...requests]){
  assert.ok(complete(c,q))
  app.viewMission(q.key)
  const [speaker,last]=closingLine(missionAt(c,q))
  if(q.key in handoff)assert.equal(speaker,handoff[q.key])
  if(!q.side&&c.skipped.includes(q.n))assert.match(app.html,/You skipped this lesson/)
  else{
   assert.ok(app.html.includes('<h3>'+cast[speaker][0]+'</h3>'),q.key)
   assert.ok(app.html.includes(last),q.key+' '+last)
  }
 }
 assert.deepEqual(clone(c),before)
})
test('Jenny and Bill hand over each choice with their own words exactly once, even after a reload',async()=>{
 const c=viridian(25)
 for(const key of rocketRoute){
  if(!['fossils','takeover'].includes(key)){clear(c,key,{check:false});continue}
  const {b,ctx}=clear(c,key,{hold:true})
  const old=clone(c)
  for(const data of [{c,b,ctx},reload(c,b,ctx),reload(c)]){
   const app=Object.assign(appFor(data.c),{b:data.b,ctx:data.ctx},{page:'result'})
   if(data.b)await app.journey('review',[])
   else app.choice()
   assert.equal(app.page,'choice')
   const [speaker,text]=closingLine(missionAt(data.c,catalogByKey[key]))
   assert.equal(speaker,key==='takeover'?12:3)
   assert.ok(app.html.includes(cast[speaker][0]))
   assert.equal(app.html.split(text).length,2)
   assert.equal(app.html.match(/data-act="chooseGroup:/g).length,3)
  }
  assert.deepEqual(clone(c),old)
  assert.ok(decide(c,ctx.main,'Rescue'))
  assert.ok(!decide(c,ctx.main,'Research'))
 }
 assert.equal(c.bag['Master Ball'],1)
})
test('League victories retain the right farewell through intermission, reload, first title and title defense',()=>{
 const c=eight(viridian(25),{check:false}),heard=new Set()
 for(const rematch of [false,true]){
  assert.ok(enterLeague(c))
  for(let n=0;n<5;n++){
   const ctx=leagueContext(c)
   const defeat=structuredClone(c)
   const lost=clearBattle(defeat,ctx,{loss:true})
   const loseView=Object.assign(appFor(defeat),lost)
   loseView.results()
   assert.doesNotMatch(loseView.html,/league-farewell/)
   const {b,q}=clearBattle(c,ctx)
   assert.equal(q.speaker,n===4?1:20+n)
   heard.add(q.closing)
   for(const data of [{c,b,ctx},reload(c,b,ctx)]){
    const start=clone(data.c)
    const app=Object.assign(appFor(data.c),{b:data.b,ctx:data.ctx})
    assert.equal(contract(app.c,app.ctx).closing,q.closing)
    for(let i=0;i<2;i++){
     app.results()
     assert.equal(app.html.split(q.closing).length,2)
     assert.doesNotMatch(app.html,/undefined|Defeat the opposing trainer/)
     assert.ok(app.html.includes(n===4?(rematch?'Title defended':'Kanto Champion'):'Elite Four · '+(n+1)+' / 4'))
     assert.ok(app.html.includes('<h3>'+cast[q.speaker][0]+'</h3>'),q.closing)
    }
    assert.deepEqual(clone(data.c),start)
   }
  }
  assert.equal(c.leagueRematches||0,Number(rematch))
 }
 assert.equal(heard.size,10)
})

import {fieldSite} from '../src/kanto/field-sites.js'
import {bannerZone,bannerState,shieldTiles} from '../src/objectives.js'
import {beaconGuard,goalTitle} from '../src/combat.js'
test('Ambush, blossom bridge and cable briefings describe the actual layout and objective',()=>{
 for(const key of ['ambush','celadon2','intercept']){
  const c=postgame(),q=catalogByKey[key],ctx=contextOf(q)
  c.place=q.place;c.region=q.region
  const b=encounter(c,ctx),site=fieldSite(b)
  const stage=missionAt(c,q),target=b.tiles[b.goal]
  if(key==='ambush'){
   assert.equal(b.place,'r11')
   assert.deepEqual(site.props,['truck','trail','truck'])
   assert.equal(stage.speaker,16);assert.equal(closingLine(stage)[0],3)
   assert.match(b.label,/two trucks/)
   assert.match(goalTitle(b),/5 rounds/)
  }else if(key==='celadon2'){
   assert.equal(target.kind,'bridge')
   assert.equal(target.prop,'')
   assert.match(b.desc,/flag on the bridge/)
   assert.doesNotMatch(b.label+b.desc+stage.closing,/fountain/i)
   assert.equal(bannerZone(b).length,5)
   b.units[0].i=b.goal
   assert.ok(bannerState(b).secure)
   b.units.find(v=>v.side).i=b.goal-1
   assert.equal(bannerState(b).text,'Contested')
  }else{
   assert.equal(b.place,'plant')
   assert.equal(b.objective,'guard')
   assert.ok(b.goalHP>0)
   assert.deepEqual(site.props,['coil','generator','coil'])
   assert.match(b.desc,/inside the beacon.*beside the beacon.*halve/)
   const t=shieldTiles(b)[0]
   assert.ok(t)
   b.units[0].i=t.i
   assert.ok(beaconGuard(b))
  }
 }
})

test('A saved Update 41 briefing is corrected along with the label and opening log on both reloads',()=>{
 for(const key of ['duel','ambush','celadon2','intercept','raid','coach2','mentor5','takeover']){
  const c=key==='duel'?fresh(25):['coach2','raid','takeover'].includes(key)?viridian(25):postgame()
  const q=catalogByKey[key],ctx=contextOf(q)
  if(key==='intercept')clear(c,'warden')
  if(rocketRoute.includes(key))for(const step of rocketRoute.slice(0,rocketRoute.indexOf(key)))clear(c,step)
  visit(c,q.place)
  const b=encounter(c,ctx)
  if(key==='duel')assert.match(b.log.at(-1),/half HP/)
  const before=clone(b)
  b.desc='Obsolete directions'
  if(key==='celadon2')b.label='At the fountain'
  if(key==='celadon2'||key==='duel')b.log[b.log.length-1]=b.label+' · Old goal.'
  const restored=reload(c,b,ctx)
  assert.ok(restored,key)
  assert.deepEqual(restored.b,before,key)
  assert.deepEqual(reload(restored.c,restored.b,restored.ctx).b,before)
 }
})

import {exercise} from './kanto-states.mjs'
import {withParty,fieldParty} from './kanto-fixtures.mjs'
import {opponents} from '../src/kanto/counters.js'
import {teamTips} from '../src/move-reminder.js'
import {rematchTip} from '../src/matchup-ui.js'
import {effectiveness} from '../src/combat.js'
test('The three birds tell a challenger before the League when the second trial opens',()=>{
 for(const id of [144,145,146]){
  const c=eight(fieldParty(172),{check:false})
  clear(c,'warden')
  const scene=catalogByKey['legend'+id+'a']
  visit(c,scene.place)
  const app={...appFor(c),home:true}
  app.brief(contextOf(scene))
  assert.ok(app.html.includes('Become Champion, then win the second trial to recruit '+species[id].name+'.'))
 }
})
test('All ten legendary meetings start without a Trainer. Old opening logs update in place and rewards stay gated',()=>{
 let meetings=0
 for(const scene of requests.filter(q=>q.edict)){
  const {c,ctx}=exercise(scene)
  withParty(c,[26,143,6,31,65,9],55)
  const b=encounter(c,ctx)
  const app={...appFor(c),home:true}
  app.brief(ctx)
  assert.match(app.html,/gains \+1 Attack and \+1 Sp. Atk/)
  assert.match(app.html,/Damage from a hit stops at the next phase .*⅔ or ⅓ HP/)
  assert.doesNotMatch(app.html,/Become Champion, then win/)
  if(b.firstEdict)assert.match(app.html,/Trial of trust.*recruit it/)
  else assert.match(app.html,/First win · .*\. Win the second trial to recruit/)
  assert.match(app.html,/⅔ HP · /)
  const foes=opponents(b),boss=foes.find(v=>v.boss)
  assert.equal(boss.id,scene.enemy[0])
  assert.equal(b.mode,'Legendary')
  assert.ok(b.log.some(row=>row.startsWith(boss.name)&&row.endsWith(' appeared!')))
  assert.doesNotMatch(b.log.join('\n'),/Trainer sent out|Wild /)
  const snapshot=clone(b)
  b.log=b.log.map(row=>row.endsWith(' appeared!')?'The opposing Trainer sent out '+row.slice(0,-10)+'!':row)
  assert.ok(b.log.some(row=>row.includes('Trainer sent out')))
  const updated=reload(c,b,ctx)
  assert.deepEqual(updated.b,snapshot)
  assert.deepEqual(reload(updated.c,updated.b,updated.ctx).b,snapshot)
  const tips=teamTips(c,foes,b.weather)
  assert.equal(new Set(tips.map(t=>[t.index,!!t.purpose].join('-'))).size,tips.length)
  for(const tip of tips.filter(t=>t.purpose)){
   assert.ok(tip.hits.includes(boss))
   assert.ok(effectiveness(tip.move,species[boss.id])>1)
  }
  if(scene.key==='legend145b'){
   assert.match(app.html,/Nidoqueen can remember Ice Beam for free/)
   assert.match(rematchTip(c,b),/Nidoqueen can remember Ice Beam for free/)
   assert.equal(tips[0].move.name,'Ice Beam')
   assert.ok(tips.some(t=>t.hits.some(v=>!v.boss)&&t.move.type==='Ground'))
   c.box[c.order[3]].condition=0
   app.brief(ctx)
   assert.doesNotMatch(app.html,/Nidoqueen can remember/)
   assert.match(app.html,/Snorlax can remember Ice Punch/)
  }
  meetings++
 }
 assert.equal(meetings,10)
})

test('The opening log separates wild catches, mission opponents, actual Trainers and legendaries across every job',()=>{
 const types=new Set()
 for(const q of [...storyline,...requests]){
  const {c,ctx}=exercise(q)
  const b=encounter(c,ctx),log=b.log.join('\n')
  if(!b.fieldLimit)continue
  const kind=b.wild?'wild':b.mode==='Legendary'?'legendary':b.objective==='duel'?'trainer':'mission'
  types.add(kind)
  const pattern={wild:/^Wild .+ appeared!$/m,trainer:/^The opposing Trainer sent out .+!$/m,legendary:/^.+ appeared!$/m,mission:/^.+ took the field!$/m}
  assert.match(log,pattern[kind],q.key)
  if(kind!=='trainer')assert.doesNotMatch(log,/The opposing Trainer/,q.key)
  const data=reload(c,b,ctx)
  assert.ok(data,q.key)
  assert.deepEqual(data.b.log,b.log,q.key)
  if(kind==='mission'){
   data.b.log=data.b.log.map(row=>row.replace(/^(.+) took the field!$/,'The opposing Trainer sent out $1!'))
   assert.deepEqual(reload(data.c,data.b,data.ctx).b.log,b.log,q.key)
  }
 }
 assert.equal(types.size,4)
})
