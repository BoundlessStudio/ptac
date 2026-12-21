import assert from 'node:assert/strict'
import test from 'node:test'
import {fieldParty,charmParty} from './kanto-fixtures.mjs'
import {fresh,viridian,visit,verify} from './kanto-path.mjs'
import {landmarks,routes,adjacent} from '../src/kanto/atlas.js'
import {access,trailTo,travelPlan,roadOpen,setPlace,startPuzzle} from '../src/kanto/travel.js'
import {habitatRoster} from '../src/kanto/world-ui.js'
import {habitatPlan,partnerSources} from '../src/kanto/sources.js'
import {catalogByKey} from '../src/story.js'
import {travel,prepareExpedition,expedition,skipLesson,need,heal,opponentsFor} from '../src/campaign.js'
import {modeBlock} from '../src/challenges.js'
import {pinTrail} from '../src/trails.js'
import {createMon} from '../src/roster.js'
import {stops,where,homes,group,tiers,wildIds} from './wild-reference.mjs'
import {ids} from './contract/reference.mjs'

const known=stops.map(p=>p.id)
const edges=[]
function road(path,method='walk',gate=''){
 const ids=path.split(' ')
 for(let n=1;n<ids.length;n++)edges.push({a:ids[n-1],b:ids[n],method,gate})
}
// From the released 2.1 map. Keep this network independent of adjacent()
// so a deleted edge cannot be skipped by every route test.
road('pallet r1 meadow viridian r2 pewter r3 moon r4 cerulean r24 r25 bill')
road('viridian forest pewter')
road('viridian r22 r23 victory indigo')
road('viridian r18 fuchsia r15 r14 r13 r12 r11 vermilion r6 saffron r5 cerulean')
road('cerulean r9 rock r10 lavender r8 saffron r7 celadon r16')
road('r17 r18')
road('viridian celadon','coach')
road('r16 r17','bicycle','flute')
road('r12 lavender','footpath','flute')
road('r10 plant','water')
for(const path of ['cerulean cave','cerulean fishing','saffron silph','saffron dojo','vermilion anne',
 'vermilion diglett r2','celadon hideout','celadon grove r3','lavender tower','fuchsia safari reserve',
 'pallet garden','cinnabar lab','cinnabar mansion'])road(path)
road('fuchsia r19 seafoam r20 cinnabar r21 pallet','water')
road('cinnabar vermilion islet','ferry')
road('r1 viridian','footpath','hedge')
road('moon r5','tunnel','shaft')
road('r19 r20','water','channel')
const edgeName=(a,b)=>[a,b].sort().join('/')
const describe=r=>edgeName(r.a,r.b)+' '+r.method+' '+r.gate
const full=charmParty(56)
full.visited=[...known]
full.opened=['rock','grove','seafoam','victory']
full.discoveries=['hedge','shaft','channel']
function here(place,hour=7){
 const c={...full,day:4,hour,visited:[...known],visits:[...full.visits],log:[]}
 setPlace(c,place)
 delete c.hunt
 return c
}
function without(c,key){
 const q=catalogByKey[key],list=q.side?'side':'done'
 return {...c,[list]:c[list].filter(n=>n!==q.n)}
}
test('All 71 roads are present in both directions and arrive at the local encounter table at the correct hour',()=>{
 assert.equal(edges.length,71)
 assert.deepEqual(routes.map(describe).sort(),edges.map(describe).sort())
 for(const id of known){
  const exits=edges.filter(e=>[e.a,e.b].includes(id)).map(e=>e.a===id?e.b:e.a)
  assert.deepEqual(adjacent(id).map(e=>e.to).sort(),exits.sort(),id)
 }
 let trips=0
 for(const road of edges)for(const [a,b] of [[road.a,road.b],[road.b,road.a]])for(let hour=0;hour<24;hour++){
  const c=here(a,hour)
  prepareExpedition(c)
  const duration=road.method==='ferry'?1+[0,5,4,3,2,1][hour%6]:1
  const p=travelPlan(c,b),key=a+' to '+b+' at '+hour
  assert.deepEqual([p.steps,p.to,p.hours],[[b],b,duration],key)
  assert.equal(travel(c,b),true,key+' refused')
  const dest=where[b]
  assert.deepEqual([c.place,c.region,c.day,c.hour,c.hunt],[b,dest.region,4+Number(hour+duration>=24),(hour+duration)%24,undefined],key)
  const next=prepareExpedition(c)
  if(dest.residents.length){
   const expected=group(c,dest,9)
   assert.deepEqual([next.place,next.enemy,next.map,next.weather],[b,expected.enemy,dest.map,expected.weather],key+' wrong outing')
  }else assert.equal(next,undefined,key+' fabricated encounter')
  trips++
 }
 assert.equal(trips,3408)
})

test('Any known location can reach every habitat in the fewest open hops, with or without optional shortcuts',()=>{
 for(const enabled of [true,false]){
  const links=edges.filter(e=>enabled||!e.gate)
  const direct=new Map(links.map(e=>[edgeName(e.a,e.b),e]))
  // All-pairs dynamic programming vs the game's live walking plan.
  const d=Object.fromEntries(known.map(a=>[a,Object.fromEntries(known.map(b=>[b,a===b?0:direct.has(edgeName(a,b))?1:Infinity]))]))
  for(const k of known)for(const a of known)for(const b of known)d[a][b]=Math.min(d[a][b],d[a][k]+d[k][b])
  let journeys=0
  for(const a of known){
   const c=enabled?here(a,23):{...without(here(a,23),'flute'),discoveries:[]}
   for(const {id:b} of homes){
    const plan=trailTo(c,b),key=a+' to '+b+' shortcuts '+enabled
    assert.ok(!plan.blocked,key+' '+plan.blocked)
    assert.equal(plan.steps.length,d[a][b],key+' distance')
    let at=a,hours=0
    for(const dest of plan.steps){
     const edge=direct.get(edgeName(at,dest))
     assert.ok(edge,key+' illegal hop '+at+' to '+dest)
     if(edge.method==='ferry')while((23+hours)%6)hours++
     hours++
     at=dest
    }
    assert.equal(at,b,key+' end')
    if(a!==b)assert.equal(travelPlan(c,b).hours,hours,key+' duration')
    journeys++
   }
  }
  assert.equal(journeys,59*53)
 }
})

test('Road discoveries, the flute and the first unvisited stop change which encounter can be reached',()=>{
 for(const e of edges.filter(e=>e.gate)){
  const c=here(e.a)
  const locked=e.gate==='flute'?without(c,'flute'):{...c,discoveries:c.discoveries.filter(k=>k!==e.gate)}
  assert.equal(roadOpen(locked,e),false,e.gate+' missing')
  assert.equal(roadOpen(c,e),true,e.gate+' found')
  assert.deepEqual(trailTo(c,e.b).steps,[e.b])
  assert.notDeepEqual(trailTo(locked,e.b).steps,[e.b])
 }
 const c=viridian(25)
 const path=travelPlan(c,'pewter')
 assert.deepEqual([path.steps,path.rest],[['r2'],1])
 assert.ok(travel(c,'pewter'))
 assert.equal(c.place,'r2')
 assert.equal(prepareExpedition(c).place,'r2')
 assert.ok(travel(c,'pewter'))
 assert.equal(c.place,'pewter')
 assert.equal(c.hunt,undefined)
 assert.deepEqual(travelPlan(c,'viridian').steps,['r2','viridian'])
})

test('A guide in the PC works, a lesson without a guide does not, and two gates protect Seafoam and Victory Road',()=>{
 const needs=[
  ['plant','swim',7],['r19','swim',7],['r20','swim',7],['r21','swim',7],
  ['grove','cut',19],['rock','flash',25],['victory','strength',74],
  ['seafoam','strength',74],['seafoam','swim',7]
 ]
 for(const [dest,gate,id] of needs){
  const c=here('viridian')
  c.opened=[]
  const helpers=dest==='seafoam'?[gate==='strength'?7:74]:[]
  // Squirtle also knows Strength, so withhold that lesson separately.
  c.box=[129,...helpers,id].map(i=>createMon(i,50,0))
  c.order=[0]
  const noTeacher={...c,techniques:c.techniques.filter(k=>k!==gate)}
  assert.equal(access(c,dest),'',dest+' with PC guide')
  assert.ok(access(noTeacher,dest),dest+' requires '+gate)
  if(dest!=='seafoam'||gate!=='strength')assert.ok(access({...c,box:c.box.slice(0,-1)},dest),dest+' requires eligible guide')
  if(['grove','rock','victory','seafoam'].includes(dest)){
   const solved={...noTeacher,opened:[dest]}
   assert.equal(!!access(solved,dest),dest==='seafoam'&&gate==='swim',dest+' solved puzzle')
  }
 }
 const c=here('viridian')
 for(const id of ['r23','victory','indigo']){
  assert.ok(access({...c,badges:c.badges.slice(0,7)},id))
  assert.equal(access(c,id),'')
 }
 assert.ok(access(without(c,'summit'),'indigo'))
 assert.equal(access({...c,ending:false},'cave'),'Become Champion.')
 assert.equal(access(c,'cave'),'')
 for(const [dest,town] of [['fishing','cerulean'],['islet','vermilion'],['reserve','fuchsia'],['garden','pallet']]){
  for(let i=0;i<3;i++){
   const missing=without(c,town+i)
   assert.ok(access(missing,dest),dest+' missing job '+i)
   assert.ok(trailTo(missing,dest).blocked)
  }
  assert.equal(access(c,dest),'')
 }
})

test('First visits solve all four field puzzles before an expedition is booked there',()=>{
 for(const [id,from] of [['grove','celadon'],['rock','r9'],['victory','r23'],['seafoam','r19']]){
  const c=here(from)
  c.opened=c.opened.filter(k=>k!==id)
  c.visited=c.visited.filter(k=>k!==id)
  const h=prepareExpedition(c),before=JSON.stringify(c)
  assert.ok(travelPlan(c,id).puzzle,id)
  assert.equal(travel(c,id),false)
  assert.equal(JSON.stringify(c),before)
  assert.deepEqual(expedition(c),h)
  visit(c,id)
  assert.equal(c.place,id)
  assert.ok(c.opened.includes(id))
  assert.equal(c.hunt,undefined)
  assert.equal(prepareExpedition(c).place,id)
 }
})

test('Explore requires the home screen and relay lesson completion or skip, and pauses during the League',async()=>{
 globalThis.__HOSTED__=true
 const {screens}=await import('../src/screens.js')
 delete globalThis.__HOSTED__
 async function explore(c,home=true){
  const briefs=[],toasts=[]
  await screens.journey.call({home,c,page:'world',brief:ctx=>briefs.push(ctx),toast:text=>toasts.push(text)},'explore',[])
  return {briefs,toasts}
 }
 const c=fresh(25)
 for(const key of ['duel','catch','catch2','relay']){
  const before=JSON.stringify(c)
  assert.deepEqual((await explore(c)).briefs,[],key+' not yet completed')
  assert.equal(JSON.stringify(c),before)
  assert.ok(skipLesson(c,key))
 }
 assert.deepEqual((await explore(c,false)).briefs,[])
 assert.deepEqual((await explore({...c,league:{n:0}})).briefs,[])
 assert.equal(c.hunt,undefined)
 const {briefs}=await explore(c)
 assert.equal(briefs.length,1)
 const q=briefs[0].expedition
 assert.equal(q.place,'viridian')
 assert.deepEqual(c.hunt.enemy,q.enemy)
 assert.equal(need(c,q),'')
 c.box[0].condition=0
 assert.match(need(c,q),/Heal/)
 for(const p of stops.filter(p=>!p.residents.length)){
  const result=await explore(here(p.id))
  assert.equal(result.briefs.length,0)
  assert.equal(result.toasts.length,1)
 }
})
test('An unvisited habitat stays hidden until Research rank two or a local trail pin',()=>{
 const c=fieldParty(57)
 for(const p of homes){
  const hidden={...c,visited:[],bond:{...c.bond,Research:7}}
  const other=homes.flatMap(h=>h.residents).find(id=>!p.residents.includes(id))
  const show=(q)=>habitatRoster(q,landmarks[p.id],false).map(r=>r.id)
  assert.deepEqual(show(hidden),[])
  assert.deepEqual(show({...hidden,trail:other}),[])
  assert.deepEqual(show({...hidden,visited:[p.id]}),p.residents)
  assert.deepEqual(show({...hidden,trail:p.residents[0]}),p.residents)
  assert.deepEqual(show({...hidden,bond:{...hidden.bond,Research:8}}),p.residents)
 }
})

test('Fly, Teleport and Dig change the encounter only on arrival and always take one hour',()=>{
 const centers=['pallet','viridian','pewter','cerulean','saffron','vermilion','celadon','lavender','fuchsia','cinnabar','indigo']
 const caves=['moon','cave','diglett','rock','seafoam','victory']
 const method={fly:['fly',16],teleport:['phase',63],dig:['burrow',50]}
 assert.deepEqual(known.filter(id=>landmarks[id].center).sort(),centers.toSorted())
 assert.deepEqual(known.filter(id=>landmarks[id].cave).sort(),caves.toSorted())
 function cross(from,to,how){
  const [tech,id]=method[how],c=here(from,23)
  if(how==='teleport')c.lastCenter=to
  if(how==='dig')c.entrance=to
  c.box=[createMon(129,35),createMon(id,35)]
  c.order=[0]
  const booked=prepareExpedition(c)
  assert.ok(booked)
  const refuse=(state,destination=to)=>{
   const before=JSON.stringify(state),key=how+' from '+from+' to '+destination
   assert.ok(travelPlan(state,destination,how).blocked,key+' plan')
   assert.equal(travel(state,destination,how),false,key+' traveled')
   assert.equal(JSON.stringify(state),before,key+' lost booked group')
  }
  refuse({...c,box:c.box.slice(0,1)})
  refuse({...c,techniques:c.techniques.filter(k=>k!==tech)})
  refuse({...c,league:{n:0}})
  refuse(c,from)
  if(how==='fly')refuse({...c,visited:c.visited.filter(k=>k!==to)})
  else refuse(c,centers.find(k=>k!==to&&k!==from))
  if(how==='dig')refuse({...c,entrance:undefined})
  assert.deepEqual(travelPlan(c,to,how),{steps:[to],to,how,hours:1})
  assert.ok(travel(c,to,how))
  const p=where[to]
  assert.deepEqual([c.place,c.region,c.day,c.hour,c.hunt],[to,p.region,5,0,undefined])
  if(how==='fly'&&caves.includes(to)){
   assert.ok(edges.some(e=>edgeName(e.a,e.b)===edgeName(to,c.entrance)),to+' remote cave exit')
  }
  const planned=prepareExpedition(c),expected=group(c,p,9)
  assert.deepEqual(planned?.enemy,expected?.enemy,how+' to '+to)
 }
 for(const {id} of homes)cross(id==='r1'?'pallet':'r1',id,'fly')
 for(const id of centers)cross('forest',id,'teleport')
 for(const cave of caves)for(const e of edges.filter(r=>[r.a,r.b].includes(cave))){
  cross(cave,e.a===cave?e.b:e.a,'dig')
 }
})

test('Pokédex routes point to a closest open habitat and distinguish reaching it from being allowed to find its resident',()=>{
 const byId=Object.fromEntries(ids.map(id=>[id,homes.filter(p=>p.residents.includes(id))]))
 const early=viridian(4,87)
 for(const id of ids){
  assert.deepEqual(partnerSources(early,id).wild.map(p=>p.id).sort(),byId[id].map(p=>p.id).sort(),'Dex map '+id)
  if(!byId[id].length)assert.equal(habitatPlan(early,id),null,'no wild route '+id)
 }
 let count=0
 for(const phase of Array.from({length:10},(_,n)=>n)){
  const complete=phase===9
  // No field techniques, local honors or shortcuts in this first model.
  // Add all of them together for the postgame, from each possible origin.
  const allowed=p=>complete||!p.gate||p.id==='r23'&&phase===8
  const roads=edges.filter(e=>(complete||!e.gate)&&allowed(where[e.a])&&allowed(where[e.b]))
  for(const start of complete?known:['viridian','vermilion','pallet']){
   const c=complete?here(start):{...early,place:start,region:where[start].region,badges:Array.from({length:phase},(_,k)=>k)}
   const hops=Object.fromEntries(known.map(k=>[k,Infinity]))
   hops[start]=0
   for(let n=1;n<known.length;n++){
    let changed=false
    for(const {a,b} of roads)for(const [from,to] of [[a,b],[b,a]]){
     if(hops[to]>hops[from]+1){hops[to]=hops[from]+1;changed=true}
    }
    if(!changed)break
   }
   for(const id of wildIds){
    const key=start+' at '+phase+' for '+id,plan=habitatPlan(c,id)
    const nearest=Math.min(...byId[id].map(p=>hops[p.id]))
    assert.ok(plan&&byId[id].some(p=>p.id===plan.place.id),key+' missing resident')
    assert.equal(hops[plan.place.id],nearest,key+' nearest location')
    if(nearest<Infinity){
     assert.equal(plan.access,'',key+' wrongly blocked')
     const n=tiers[id]
     const req=n<=phase?'':n===9?'Become Champion':n+' Badge'+(n===1?'':'s')
     assert.equal(plan.requirement,req,key+' Badge or Champion lock')
    }else assert.ok(plan.access||plan.requirement,key+' unreachable habitat lacks explanation')
    count++
   }
  }
 }
 assert.equal(count,(9*3+59)*124)
})

// Enter through the same screen commands a tap invokes. Only rendering,
// storage and audio are replaced. Booking, access, reveal and battle setup
// use the live handlers, including the separate Formation path.
async function fieldScreen(c){
 globalThis.__HOSTED__=true
 const {screens}=await import('../src/screens.js')
 delete globalThis.__HOSTED__
 const {formationScreens}=await import('../src/formation.js')
 const panel={replaceChildren(){}}
 return {...screens,...formationScreens,c,ctx:{},home:true,page:'world',started:[],messages:[],saves:0,seq:0,
  settings:{difficulty:'Standard'},audio:{setScene(){}},stage:{bind(){}},hud:panel,modal:panel,float:panel,
  modalState(){},formPaint(){},save(){this.saves++},toast(t){this.messages.push(t)},
  dialog(page,name,html,opts){this.page=page;this.controls=opts.foot},
  start(b,ctx){this.started.push({b,ctx})}}
}

test('Battle and Formation use the group the player was shown at all 53 habitats, even after cancelling Formation',async()=>{
 let launches=0
 for(const p of homes){
  const c=charmParty(439)
  visit(c,p.id)
  const app=await fieldScreen(c),expected=group(c,p,9)
  await app.journey('explore',[])
  assert.equal(app.page,'brief',p.id)
  assert.match(app.controls,/data-act="formation"/)
  assert.match(app.controls,/data-act="deploy"/)
  assert.deepEqual(app.preview.expedition.enemy,expected.enemy,p.id+' preview')
  assert.equal(c.hunt.revealed,undefined,p.id+' early reveal')
  await app.formOpen()
  assert.ok(app.formation,p.id+' formation unavailable')
  const wild=b=>b.units.filter(v=>v.wild).map(v=>[v.id,v.level,v.iv,v.nature,v.luminous])
  const lineup=wild(app.b)
  assert.deepEqual(lineup.map(m=>m[0]),expected.enemy,p.id+' wrong formation')
  assert.equal(app.saves,1)
  assert.equal(c.hunt.revealed,expected.enemy.at(-1))
  const seen=structuredClone(c.hunt)
  await app.formCommand('formCancel')
  assert.equal(app.page,'brief',p.id+' return')
  await app.journey('deploy',[])
  assert.equal(app.started.length,1,p.id+' deployment')
  const [{b,ctx}]=app.started
  assert.equal('booking' in ctx,false)
  verify(c,b,ctx)
  assert.deepEqual([b.place,b.id,b.weather],[p.id,p.map,expected.weather],p.id+' battlefield')
  assert.deepEqual(wild(b),lineup,p.id+' changed individuals')
  assert.deepEqual(ctx.expedition.enemy,expected.enemy)
  assert.equal(ctx.expedition.locked,true)
  assert.deepEqual(c.hunt,seen,p.id+' changed booking')
  await app.journey('deploy',[])
  assert.equal(app.started.length,1,p.id+' duplicate launch')
  launches++
 }
 assert.equal(launches,53)
})

test('A stale Battle or Formation tap cannot start a different hunt or reveal a refused group',async()=>{
 const states=['traveled','rested','rebooked','same residents','pending','fainted','league','puzzle','left brief','left map','before relay','new pin']
 for(const action of ['Battle','Formation'])for(const state of states){
  if(action==='Formation'&&state==='left map')continue // In battle this is the separate rearrange command.
  const c=state==='same residents'?Object.assign(fieldParty(232),{day:2,hour:7}):charmParty(92)
  if(state==='puzzle'){
   visit(c,'r9')
   c.opened=c.opened.filter(id=>id!=='rock')
   c.visited=c.visited.filter(id=>id!=='rock')
  }
  const app=await fieldScreen(c)
  await app.journey('explore',[])
  assert.ok(app.preview.expedition)
  if(state==='traveled')assert.ok(travel(c,'forest'))
  if(state==='rested'||state==='rebooked')assert.ok(heal(c))
  if(state==='rebooked')assert.ok(prepareExpedition(c))
  if(state==='same residents'){
   // Both mornings show Farfetch’d and Nidoran♀. The individuals change.
   const old=app.preview.expedition
   assert.deepEqual(old.enemy,[83,29])
   assert.deepEqual(opponentsFor(c,app.preview)[0].iv,[1,0,2,3,2,3])
   assert.ok(heal(c))
   const next=prepareExpedition(c)
   assert.deepEqual([next.enemy,next.weather,next.level,next.rare],[old.enemy,old.weather,old.level,old.rare])
   assert.deepEqual(opponentsFor(c,{expedition:next})[0].iv,[1,3,2,0,2,0])
   verify(c)
  }
  if(state==='pending')delete c.picks.fossilLab
  if(state==='fainted')for(const m of c.box)m.condition=0
  if(state==='league')c.league={n:0}
  if(state==='puzzle')assert.ok(startPuzzle(c,'rock'))
  if(state==='left brief')app.page='world'
  if(state==='left map')app.home=false
  if(state==='before relay')c.done=c.done.filter(n=>n!==catalogByKey.relay.n)
  if(state==='new pin')assert.ok(pinTrail(c,app.preview.expedition.enemy[0]))
  const key=action+' '+state,before=JSON.stringify(c)
  if(action==='Battle')await app.journey('deploy',[])
  else await app.formOpen()
  assert.equal(app.started.length,0,key+' launched')
  assert.equal(!!app.formation,false,key+' showed formation')
  assert.equal(JSON.stringify(c),before,key+' changed booking')
  assert.equal(app.saves,0,key+' saved')
 }
})
test('An unfinished field puzzle or pending choice stops both Explore and the wild game mode before booking',async()=>{
 for(const state of ['puzzle','choice']){
  const c=charmParty(92)
  if(state==='puzzle'){
   visit(c,'r9')
   c.opened=c.opened.filter(id=>id!=='rock')
   c.visited=c.visited.filter(id=>id!=='rock')
   assert.ok(startPuzzle(c,'rock'))
  }else delete c.picks.fossilLab
  const app=await fieldScreen(c),before=JSON.stringify(c)
  await app.journey('explore',[])
  assert.equal(app.page,'world',state+' opened Explore')
  assert.ok(modeBlock(c,'wild'),state+' wild mode available')
  app.page='modes'
  await app.gameMode('wild')
  assert.equal(app.page,'modes',state+' opened wild game mode')
  assert.equal(JSON.stringify(c),before,state+' booked a hunt')
 }
})

test('Wild game mode and Formation start the advertised residents at every habitat and refuse all six empty stops',async()=>{
 for(const p of stops){
  const c=charmParty(403)
  visit(c,p.id)
  const app=await fieldScreen(c),before=JSON.stringify(c)
  app.page='modes'
  await app.gameMode('wild')
  if(!p.residents.length){
   assert.equal(app.page,'modes',p.id+' offered a hunt')
   assert.equal(app.messages.length,1)
   assert.equal(JSON.stringify(c),before,p.id+' fabricated a booking')
   continue
  }
  const expected=group(c,p,9)
  assert.equal(app.page,'brief',p.id+' missing brief')
  assert.deepEqual(app.preview.expedition.enemy,expected.enemy,p.id+' wrong residents')
  await app.formOpen()
  await app.formCommand('formStart')
  assert.equal(app.started.length,1,p.id+' formation did not start')
  const [{b,ctx}]=app.started
  assert.equal('booking' in ctx,false)
  assert.equal(ctx.expedition.locked,true,p.id+' unlocked group')
  assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.id),expected.enemy,p.id+' wrong encounter')
  verify(c,b,ctx)
 }
})

test('Refreshing the briefing after a new pin allows a real launch and keeps the original leader',async()=>{
 const c=charmParty(92),app=await fieldScreen(c)
 await app.journey('explore',[])
 const original=app.preview.expedition.enemy
 const target=where[c.place].residents.find(id=>!original.includes(id))
 c.clues={[target]:2}
 assert.ok(pinTrail(c,target))
 const old=app.preview
 await app.journey('deploy',[])
 assert.equal(app.started.length,0,'old party launched')
 assert.equal(c.hunt.revealed,undefined,'stale pin revealed a new group')
 app.brief(old)
 const planned=[...original.slice(0,-1),target]
 assert.deepEqual(app.preview.expedition.enemy,planned)
 await app.journey('deploy',[])
 assert.equal(app.started.length,1,'updated pin refused')
 const [{b,ctx}]=app.started
 assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.id),planned)
 assert.equal(b.units.find(v=>v.uid===b.trailUid).id,target)
 assert.equal(ctx.expedition.replaced,original.at(-1))
 verify(c,b,ctx)
})
