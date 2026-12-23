import assert from 'node:assert/strict'
import test from 'node:test'
import {catalogByKey as jobs,storyline,requests} from '../src/story.js'
import {charmParty,fieldParty} from './kanto-fixtures.mjs'
import {fresh,viridian,visit,save} from './kanto-path.mjs'
import {setPlace} from '../src/kanto/travel.js'
import {birdSignal} from '../src/kanto/sightings.js'
import {discoveries,noteSurvey,safariLoan,harborSpecies,claimDiscovery,discoveryLock} from '../src/kanto/discoveries.js'
import {contract,encounter,need,expedition,prepareExpedition,missedCatch,skipLesson,firstOuting,fieldLoan,
 revealExpedition,settle,canRun,leaveWild,travel,firstHuntTip,firstBattleTip} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {catchAllowed} from '../src/capacity.js'
import {restoreSave} from '../src/saves.js'
import {pinTrail,resolveTrail} from '../src/trails.js'
import {ids} from './contract/reference.mjs'
import {stops,homes,where,group} from './wild-reference.mjs'

const ctxFor=q=>({[q.side?'side':'main']:q.n})
function remove(c,key){
 const q=jobs[key],list=q.side?'side':'done'
 c[list]=c[list].filter(n=>n!==q.n)
 return c
}
function ready(key){
 const c=remove(charmParty(74),key)
 setPlace(c,jobs[key].place)
 return c
}
test('Oak’s two grass encounters use only the selected tracks, in order, with four different starters',()=>{
 for(const starter of [1,4,7,25]){
  const c=fresh(starter)
  for(const [key,possible] of [['catch',[16]],['catch2',[19,69]]]){
   const ctx=ctxFor(jobs[key])
   assert.ok(need(c,contract(c,ctx)),key+' predecessor is required')
   assert.ok(skipLesson(c,key==='catch'?'duel':'catch'))
   for(const pick of [undefined,16,19,69,151]){
    const state={...c,grassPick:pick},q=contract(state,ctx)
    const expected=possible.includes(pick)?pick:possible[0]
    assert.deepEqual(q.enemy,[expected],key+' track '+pick)
    assert.equal(need(state,q),'')
    const b=encounter(state,ctx),wild=b.units.filter(v=>v.wild)
    assert.deepEqual(wild.map(v=>v.id),[expected])
    assert.equal(b.mode,'Story')
    assert.equal(b.objective,'capture')
    assert.equal(b.bag['Poké Ball'],12)
   }
  }
 }
})
test('Missed catches only reopen at Viridian, once per lesson, without changing the booked expedition',()=>{
 const c=viridian(25)
 const plan=prepareExpedition(c),first=jobs.catch.n,second=jobs.catch2.n
 for(const absent of [{place:'r1'},{league:{n:0}},{puzzle:{id:'rock'}},{box:[...c.box,...c.box,...c.box]},{skipped:[]}]){
  assert.equal(missedCatch({...c,...absent}),undefined)
 }
 for(const main of [first,second]){
  assert.equal(missedCatch(c).n,main)
  for(const id of ids){
   const ctx={main,routeCatch:id},allowed=main===first?id===16:id===19||id===69
   const q=contract(c,ctx)
   assert.equal(!!q,allowed,'grass choice '+main+'/'+id)
   if(!allowed)continue
   assert.equal(need(c,q),'')
   assert.deepEqual(encounter(c,ctx).units.filter(v=>v.wild).map(v=>v.id),[id])
   for(const bad of [{replay:true},{side:1},{kind:'sandbox'},{league:1},{expedition:plan}]){
    assert.equal(contract(c,{...ctx,...bad}),undefined)
   }
  }
  const ticket=contract(c,{main,routeCatch:main===first?16:19})
  c.skipped=c.skipped.filter(i=>i!==main)
  assert.ok(need(c,ticket),'old invitation still works')
 }
 assert.equal(missedCatch(c),undefined)
 assert.deepEqual(expedition(c),plan)
})
test('The first Viridian expedition lends one helper only until a real partner or Badge exists',()=>{
 const c=viridian(4)
 for(const [change,intro,loan] of [[{},true,true],[{expeditions:1},false,true],[{badges:[0]},false,false],
  [{place:'r1'},false,false],[{box:[...c.box,...c.box]},true,false],[{skipped:[]},true,false]]){
  const state={...c,...change},ctx={expedition:expedition(state)}
  assert.equal(firstOuting(state),intro)
  assert.equal(fieldLoan(state,ctx),loan)
  const b=encounter(state,ctx)
  assert.equal(b.units.filter(v=>!v.side).length,1+Number(loan))
  if(intro)assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.i),[42,20].slice(0,ctx.expedition.enemy.length))
 }
})

test('Every story and request variant keeps trainer opponents out of wild battles',()=>{
 const base=charmParty(136)
 assert.deepEqual([storyline.length,requests.length],[44,78])
 for(const commitment of ['Research','Rescue','League'])for(const grassPick of [19,69]){
  const c={...base,commitment,grassPick}
  const wild=[]
  for(const job of [...storyline,...requests]){
   const q=contract(c,ctxFor(job))
   assert.equal(q.key,job.key)
   if(q.wild)wild.push([q.key,q.place,q.enemy])
  }
  const expected=[['catch','r1',[16]],['catch2','meadow',[grassPick]],['flute','r12',[143]]]
  if(commitment==='Research')expected.push(['silphTest','silph',[81,100,132]])
  assert.deepEqual(wild,expected,commitment+' grass '+grassPick)
 }
})

test('The Route 12 Snorlax requires Fuji. Only Research gets wild Pokémon on the Silph rooftop',()=>{
 const c=ready('flute'),ctx=ctxFor(jobs.flute),q=contract(c,ctx)
 assert.equal(need(c,q),'')
 assert.ok(need(remove(structuredClone(c),'fuji'),q))
 assert.ok(need({...c,place:'r11'},q))
 assert.deepEqual(encounter(c,ctx).units.filter(v=>v.wild).map(v=>v.id),[143])
 const party=ready('silphTest'),side=ctxFor(jobs.silphTest)
 assert.equal(expedition(party),undefined,'Silph is not an ordinary habitat')
 for(const [commitment,enemy,goal] of [['Research',[81,100,132],'defeat'],['Rescue',[42,82,97,105],'escort'],['League',[18,130,112,148,65],'duel']]){
  const state={...party,commitment,badges:[0,1,2,3]},job=contract(state,side)
  assert.equal(need(state,job),'')
  assert.ok(need({...state,badges:[0,1,2]},job))
  assert.ok(need(remove(structuredClone(state),'takeover'),job))
  const b=encounter(state,side),foes=b.units.filter(v=>v.side)
  assert.equal(b.objective,goal)
  assert.deepEqual(foes.map(v=>v.id),enemy)
  assert.deepEqual(foes.filter(v=>v.wild).map(v=>v.id),commitment==='Research'?enemy:[],commitment+' rooftop')
 }
})
for(const [id,place,a,b,first,second,prior] of [
 [144,'seafoam',28,29,'frost','tide'],[145,'plant',36,37,'current','storm'],
 [146,'victory',32,23,'flare','ash'],[150,'cave',38,39,'quake','mirror','casefile'],
 [151,'garden',3,1,'seed','echo','trace']
])test('Guardian '+id+' has two gated meetings at '+place+' and no random hunt',()=>{
 const opening='legend'+id+'a',returning='legend'+id+'b'
 const c=remove(ready(opening),returning)
 c.caught=c.caught.filter(i=>i!==id)
 assert.equal(c.place,place)
 assert.equal(pinTrail(c,id),false)
 assert.ok(homes.every(p=>!p.residents.includes(id)))
 const ctx=ctxFor(jobs[opening]),retry=ctxFor(jobs[returning])
 const q=contract(c,ctx)
 assert.ok(need(c,contract(c,retry)),'missing first win')
 assert.equal(need(c,q),'')
 assert.equal(!!need({...c,ending:false},q),id>=150,'first meeting Champion requirement')
 if(prior)assert.ok(need(remove(structuredClone(c),prior),q),prior+' should be required')
 function checkMeeting(context,map,edict,level){
  const game=encounter(c,context)
  const boss=game.units.find(v=>v.boss)
  assert.deepEqual([game.mode,game.place,game.id,game.edict,boss.id,boss.level],['Legendary',place,map,edict,id,level])
  assert.ok(game.units.every(v=>!v.wild))
 }
 checkMeeting(ctx,a,first,id>=150?48:id===146?43:30)
 c.side.push(jobs[opening].n)
 const repeat=contract(c,retry)
 assert.ok(need(c,q))
 assert.ok(need({...c,ending:false},repeat),'return requires Champion')
 assert.equal(need(c,repeat),'')
 assert.equal(repeat.trial.previous,first)
 checkMeeting(retry,b,second,54)
 c.side.push(jobs[returning].n)
 assert.ok(need(c,repeat),'completed meeting offered again')
})

const assignments={bugs:'forest',lantern:'moon',pool:'cerulean',buoy:'vermilion',chime:'tower',quick:'safari',quiet:'reserve',relay:'victory',echo:'cave'}
function survey(key,{hour=12,place=assignments[key],end='win',foe,party,flags={},faints=0,capture=true}={},expected=true){
 const c=fieldParty(818)
 Object.assign(c,{hour,place,techniques:['strength','flash'],discoveries:['shaft'],...flags})
 const v={uid:8,id:10,wild:true,side:1,caughtRound:3,caughtIn:'Net Ball',caughtUnhurt:true,...foe}
 const units=(party||[{id:1},{id:7}]).map((p,j)=>({uid:j+1,hp:1,side:0,deployed:true,...p}))
 const b={end,units:[...units,v],captured:capture?[8]:[],report:[{faints}]}
 const r={extras:[]}
 for(let i=0;i<2;i++)noteSurvey(c,b,{place},r)
 assert.equal(c.observations?.includes(key)??false,expected,key+' trigger '+JSON.stringify({hour,place,end,foe,party,flags,faints,capture}))
 assert.equal(r.extras.length,Number(expected),key+' should award once')
}
test('Nine location surveys require the right time, catch, party or outcome and can only award once',()=>{
 assert.deepEqual(Object.fromEntries(Object.entries(discoveries).filter(([,d])=>d.goal).map(([k,d])=>[k,d.place])),assignments)
 for(const key of Object.keys(assignments))survey(key,{place:'pallet'},false)
 for(const hour of Array.from({length:24},(_,i)=>i)){
  const tide=[72,98,90,116][Math.floor(hour/6)]
  assert.equal(harborSpecies({hour}),tide)
  for(const id of [72,98,90,116])survey('buoy',{hour,foe:{id}},id===tide)
 }
 for(const capture of [false,true]){
  survey('bugs',{capture},capture)
  survey('bugs',{capture,foe:{id:25}},false)
  for(const caughtIn of ['Dusk Ball','Net Ball','Poké Ball','Master Ball']){
   survey('lantern',{capture,foe:{id:41,caughtIn}},capture&&caughtIn==='Dusk Ball')
   survey('lantern',{place:'rock',capture,foe:{id:41,caughtIn}},false)
  }
  for(const caughtIn of ['Dusk Ball','Net Ball','Poké Ball','Master Ball'])for(const id of [10,60]){
   survey('pool',{capture,foe:{id,caughtIn}},capture&&id===60&&caughtIn==='Net Ball')
  }
  for(const caughtRound of [1,2,3,4])survey('quick',{capture,foe:{caughtRound}},capture&&caughtRound<=3)
  for(const caughtIn of ['Master Ball','Net Ball','Great Ball'])for(const caughtUnhurt of [false,true])
   survey('quiet',{capture,foe:{caughtIn,caughtUnhurt}},capture&&caughtUnhurt&&caughtIn!=='Master Ball')
 }
 for(const end of ['win','loss','run']){
  const won=end==='win'
  survey('chime',{end,capture:false,foe:{id:92}},won)
  survey('chime',{end,capture:false,foe:{id:92,wild:false}},false)
  survey('chime',{end,capture:false,foe:{id:104}},false)
  survey('relay',{end,capture:false},won)
  survey('echo',{end,capture:false},won)
 }
 for(const flags of [{discoveries:[]},{techniques:['strength']},{techniques:['flash']}])survey('relay',{flags},false)
 for(const field of [{id:7,npc:true},{id:7,deployed:false},{id:43}])survey('relay',{party:[{id:1},field]},false)
 survey('relay',{party:[{id:1},{id:7,reserve:true}]},true)
 survey('echo',{faints:1},false)
 survey('echo',{party:[{id:7,hp:0}]},false)
 survey('echo',{party:[{id:7,deployed:false}]},false)
 for(const p of homes)for(const claimed of [false,true]){
  const loan=p.id==='safari'||p.id==='reserve'?2:p.id==='cerulean'&&!claimed?1:0
  assert.equal(safariLoan({discoveries:claimed?['pool']:[]},p.id),loan)
 }
})

test('Trail clues check 124 versus 125 Speed, deployment, transformation, receiver and catch precedence',()=>{
 for(const speed of [124,125])for(const deployed of [false,true])for(const npc of [false,true])
  for(const original of [null,124,125])for(const commitment of ['Research','League'])for(const found of [false,true]){
   const c={...fieldParty(12),place:'forest',commitment,trail:25}
   const u={speed,original:original&&{speed:original},deployed,npc,side:0}
   const q={region:0,place:'forest',trail:25,enemy:found?[25,10]:[10,11]}
   resolveTrail(c,{units:[u]},q,[])
   const two=found||commitment==='Research'||deployed&&!npc&&(original??speed)>=125
   assert.equal(c.clues[25],two?2:1,'clue rate')
   resolveTrail(c,{units:[u]},q,[25])
   assert.equal(c.trail,undefined)
   assert.equal(c.clues[25],undefined)
  }
})

test('Every habitat rebooks exactly once on a win, Run or blackout. Only a win earns new trail clues',()=>{
 const journey=charmParty(60)
 let total=0
 for(const p of homes){
  visit(journey,p.id)
  for(const result of ['win','run','loss']){
   const c=structuredClone(journey)
   Object.assign(c,{hour:23,day:61,seed:580139})
   const first=group(c,p,9),target=first.enemy[0]
   assert.ok(pinTrail(c,target))
   c.clues={[target]:1}
   revealExpedition(c,prepareExpedition(c))
   const ctx={expedition:expedition(c)},b=encounter(c,ctx)
   const key=p.id+' '+result,before=c.expeditions,priorSeed=c.seed,home=c.lastCenter
   assert.deepEqual(ctx.expedition.enemy,first.enemy)
   if(result==='run'){
    for(let i=0;i<10&&!canRun(b,ctx)&&!b.end;i++)auto(b)
    assert.ok(leaveWild(c,b,ctx),key+' run')
   }else{
    // Test the campaign outcome boundary separately from AI battle results.
    b.end=result
    settle(c,b,ctx)
   }
   assert.deepEqual([c.expeditions,c.hunt,c.day,c.hour,c.place],
    [before+1,undefined,62,{win:1,run:0,loss:7}[result],result==='loss'?home:p.id],key+' clock and destination')
   assert.equal(c.seed,(priorSeed*1664525+1013904223)%2**32,key+' draw advances')
   assert.equal(c.clues[target],result==='win'?2:1,key+' clues')
   const snapshot=JSON.stringify(c)
   assert.equal(leaveWild(c,b,ctx),false)
   assert.equal(settle(c,b,ctx),b.reward)
   assert.equal(JSON.stringify(c),snapshot,key+' paid twice')
   const restored=restoreSave(JSON.parse(JSON.stringify(save(c))))
   assert.ok(restored,key+' campaign reload')
   const next=restored.c,plan=group(next,where[next.place],9)
   const q=prepareExpedition(next)
   assert.deepEqual(next.hunt?.enemy,plan?.enemy,key+' next natural group')
   assert.equal(q?.weather,plan?.weather,key+' next weather')
   total++
  }
 }
 assert.equal(total,159)
})

test('Discovery trails require their actual location, clock, survey or guide before guaranteeing the next local group',()=>{
 const base=charmParty(403)
 for(const [key,place,id] of [['bugs','forest',25],['dance','moon',35],['pier','fishing',147],['channel','r19',147]]){
  const c=structuredClone(base)
  visit(c,place)
  assert.equal(discoveries[key].place,place)
  assert.equal(discoveries[key].trail,id)
  if(key==='bugs'){
   assert.equal(claimDiscovery(c,key),false)
   c.observations=['bugs']
  }
  if(key==='dance'){
   for(let hour=0;hour<24;hour++){
    const ok=hour<6||hour>=18
    assert.equal(claimDiscovery({...structuredClone(c),hour},key),ok,'Clefairy at '+hour)
   }
   c.hour=18
  }
  if(id===147)assert.equal(claimDiscovery({...c,techniques:c.techniques.filter(k=>k!=='swim')},key),false)
  for(const flags of [{league:{n:0}},{puzzle:{id:'grove'}},{place:'pallet'}]){
   assert.equal(claimDiscovery({...c,...flags},key),false,key+' inactive')
  }
  assert.equal(discoveryLock(c,key),'')
  assert.ok(claimDiscovery(c,key))
  assert.equal(claimDiscovery(c,key),false)
  assert.equal(c.clues[id],2)
  assert.equal(c.trail,undefined,'an earned clue should not hijack the live pin')
  assert.ok(pinTrail(c,id))
  assert.ok(prepareExpedition(c).enemy.includes(id),key+' guaranteed')
  assert.ok(restoreSave(JSON.parse(JSON.stringify(save(c)))),key+' reload')
 }
})

test('Journey supplies use the local loan, Research rank, discount and remaining balls without changing the wild draw',()=>{
 const early=fieldParty(240),late=charmParty(240)
 for(const [player,price] of [[early,12],[late,9]])for(const p of homes){
  const base={...player,place:p.id,region:p.region,ending:true,badges:[0,1,2,3,4,5,6,7],caught:ids}
  const expected=group(base,p,9)
  for(const score of [2,3])for(const claimed of [true,false])for(const coins of [price-1,price])
   for(const stock of ['','Poké Ball','Great Ball','Ultra Ball','Quick Ball','Net Ball','Dusk Ball','Timer Ball','Premier Ball','Master Ball']){
    const c={...base,bond:{...base.bond,Research:score},coins,bag:stock?{[stock]:1}:{},discoveries:claimed?['pool','lantern']:[]}
    const q=expedition(c)
    const loan=['safari','reserve'].includes(p.id)?2:p.id==='cerulean'&&!claimed?1:0
    const supplies=score===3?2:0
    const dusk=p.id==='moon'&&!claimed?1:0
    const emergency=!loan&&!dusk&&!supplies&&coins<price&&(!stock||stock==='Master Ball')?3:0
    const key=p.id+' rank '+score+' coins '+coins+' '+stock
    assert.deepEqual([q.netLoan||0,q.supplies,q.emergency||0],[loan,supplies,emergency],key+' loan')
    assert.equal(q.duskLoan||0,dusk,key+' Dusk Ball')
    assert.deepEqual(q.enemy,expected.enemy,key+' rerolled')
   }
 }
 const first=viridian(25)
 first.coins=0
 first.bag={}
 for(const available of [0,1,2,6]){
  const c={...first,box:Array(5000-available).fill(first.box[0])}
  const q=prepareExpedition(c)
  assert.equal(q.emergency,3)
  assert.equal(q.setup,available?firstHuntTip:firstBattleTip)
  const b=encounter(c,{expedition:q})
  assert.equal(b.bag['Poké Ball'],3)
  const targets=b.units.filter(v=>v.wild)
  assert.equal(catchAllowed(b,targets[0]),available>0)
  b.captured.push(targets[0].uid)
  assert.equal(catchAllowed(b,targets[1]),available>1)
 }
})
test('A pending choice or stale briefing cannot launch the wrong expedition',()=>{
 const c=charmParty(92)
 const old=prepareExpedition(c)
 delete c.picks.fossilLab
 assert.ok(need(c,old))
 const pending=JSON.stringify(c)
 assert.equal(travel(c,'forest'),false)
 assert.equal(JSON.stringify(c),pending)
 c.picks.fossilLab=138
 assert.equal(need(c,old),'')
 const b=encounter(c,{expedition:old})
 assert.ok(travel(c,'forest'))
 assert.ok(need(c,old))
 const current=JSON.stringify(c)
 b.end='win'
 settle(c,b,{expedition:old})
 assert.equal(JSON.stringify(c),current,'stale encounter paid out')
})

test('Guardian sightings occur only on the four approach routes and three home boards, with the correct follow-up encounter',()=>{
 const signals={r19:144,r20:144,seafoam:144,r10:145,plant:145,r23:146,victory:146}
 const base=charmParty(618)
 for(const p of stops)for(const step of [0,1,2]){
  const c=structuredClone(base),id=signals[p.id]
  if(id){
   if(step<2)remove(c,'legend'+id+'b')
   if(!step)remove(c,'legend'+id+'a')
  }
  setPlace(c,p.id)
  const before=JSON.stringify(c),signal=birdSignal(c)
  assert.equal(JSON.stringify(c),before,p.id+' sighting advanced the campaign')
  if(!id){
   assert.equal(signal,undefined,p.id+' stray sighting')
   continue
  }
  assert.ok(signal,p.id+' missing guardian sighting '+id)
  const home=({144:'seafoam',145:'plant',146:'victory'})[id]
  const phase=step===2?'end':step===1?'later':p.id===home?'here':'near'
  const job='legend'+id+(step?'b':'a')
  assert.deepEqual([signal.id,signal.home,signal.mission,signal.stage],[id,home,job,phase],p.id+' stage '+step)
  assert.equal(!!need(c,contract(c,ctxFor(jobs[job]))),step===2||p.id!==home,p.id+' mission access '+step)
  assert.ok(!expedition(c).enemy.includes(id),p.id+' sighting must not add a wild guardian')
 }
})
