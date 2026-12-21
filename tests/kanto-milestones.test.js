import {grant,rewardLines} from '../src/kanto/rewards.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {claimFeat,milestoneStates,noteFeats,fieldMedicine,fieldCall,fieldCallAvailable} from '../src/kanto/milestones.js'
import {milestoneAction} from '../src/kanto/milestone-ui.js'
import {centrePanel} from '../src/centre.js'
import {signals} from '../src/kanto/silph.js'
import {missionAt,unmet,standing,benefits,ranks,rankAt} from '../src/kanto/progress.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {birdSignals,birdSignal} from '../src/kanto/sightings.js'
import {party,price,healAtCentre} from '../src/kanto/care.js'
import {noteSurvey} from '../src/kanto/discoveries.js'
import {partnerSources} from '../src/kanto/sources.js'
import {expedition,guestFor,advance} from '../src/campaign.js'
import {catalogByKey,complete} from '../src/story.js'
import {pinTrail,trailForecast,resolveTrail,progress} from '../src/trails.js'
import {localPool,whereabouts} from '../src/kanto/atlas.js'
import {fresh,clear,champion,save,verify,eight,visit,rocketRoute,helper} from './kanto-path.mjs'
import {fieldParty,charmParty} from './kanto-fixtures.mjs'
import {restoreSave} from '../src/saves.js'
import {newRun,stageFor,runBattle,prizeFor} from '../src/challenges.js'

const options={check:false}
const atSilph=group=>eight(fieldParty(81),{...options,group})
const reload=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c
const state=(c,k)=>milestoneStates(c).find(m=>m.key===k)
const groups=Object.keys(signals)

test('All fifteen awards are based on evidence and collectible once, with the correct organization, before and after reload',()=>{
 const start=fresh()
 assert.equal(claimFeat(start,'tactics'),false)
 assert.equal(fieldMedicine(start),false)
 const c=charmParty()
 visit(c,'forest')
 c.bag.Potion=0
 assert.ok(!fieldMedicine(c))
 c.bag.Potion=1
 assert.ok(fieldMedicine(c));assert.equal(c.bag.Potion,0);assert.ok(!fieldMedicine(c))
 const event={units:[{wild:true,luminous:true}],end:'escaped'},r={extras:[]}
 noteFeats(c,event,{wild:true},r)
 noteFeats(c,event,{wild:true},r)
 assert.equal(r.extras.length,1)
 noteFeats(c,{units:[],end:'win',report:[{protected:true,upset:true}]},{objective:'guard'},r)
 assert.equal(milestoneStates(c).length,15)
 assert.deepEqual(milestoneStates(c).filter(m=>!m.done).map(m=>m.key),[])
 for(const org of groups)c.bond[org]=20
 assert.equal(claimFeat(c,'constructor'),false)
 for(const m of milestoneStates(c)){
  assert.ok(m.available)
  const before=c.bond[m.org]
  assert.equal(claimFeat(c,m.key)[0],m.org+' +1')
  assert.equal(c.bond[m.org],before+1)
  assert.ok(!claimFeat(c,m.key))
  const copy=reload(c)
  assert.equal(state(copy,m.key).claimed,true)
  assert.equal(claimFeat(copy,m.key),false)
 }
 assert.deepEqual(c.bond,{Research:25,Rescue:25,League:25})
 for(const [k,v] of [['feats','constructor'],['feats','safe'],['claimedFeats','medic'],['claimedFeats','wrong']]){
  const bad=structuredClone(c);bad[k].push(v)
  assert.ok(!restoreSave(save(bad)))
 }
 const bad=fieldParty(2);bad.claimedFeats=['legend']
 assert.ok(!restoreSave(save(bad)))
})

test('the shipment milestone names Vermilion City’s harbor and the Power Plant',()=>{
 const c=fieldParty(3)
 assert.match(state(c,'intercept').label,/Vermilion City’s harbor or protect Zapdos at the Power Plant/)
 for(const key of ['raid','harbor']){
  noteFeats(c,{end:'win',units:[]},catalogByKey[key],{extras:[]})
  assert.equal(state(c,'intercept').done,key==='harbor')
 }
})

test('A blackout, a wild hunt, a revived casualty, side switching and a lesson cannot fake the trainer or clean rescue milestones',()=>{
 const team=[{side:0,deployed:true,hp:15,level:6},{side:1,hp:12,level:7}]
 for(const [q,end,faints,expected] of [
  [{tutorial:true},'win',0,[]],[{},'loss',0,[]],[{wild:true},'win',0,[]],
  [{edict:'tide'},'win',0,[]],[{objective:'rescue'},'win',1,['higher']],
  [{objective:'rescue'},'win',0,['safe','flawless','higher']],
  [{objective:'rescue',rocket:2},'win',0,['safe','freed','flawless','higher']],
  [{objective:'siege'},'win',0,['flawless','higher','tactics']],
  [{objective:'control'},'win',1,['higher','tactics']],
  [{objective:'sneak'},'win',1,['higher','tactics']],
  [{objective:'guard',key:'intercept'},'win',1,['intercept','higher']],
  [{objective:'duel',rematch:0},'win',1,['higher','rematch']]
 ]){
  const c=fieldParty(3),r={extras:[]},b={end,units:team,report:[{faints},{protected:true,upset:true}]}
  noteFeats(c,b,q,r);noteFeats(c,b,q,r)
  assert.deepEqual(c.feats||[],expected,q.objective)
  assert.equal(r.extras.length,Number(!!expected.length))
 }
 const c=charmParty();visit(c,'cave')
 const testBattle={units:team,captured:[],end:'win',report:[{faints:1}]}
 noteSurvey(c,testBattle,{place:'cave'},{extras:[]})
 assert.ok(!c.observations?.includes('echo'))
 testBattle.report[0].faints=0;noteSurvey(c,testBattle,{place:'cave'},{extras:[]})
 assert.ok(c.observations.includes('echo'))
})

test('The exact reputation threshold applies real supplies, prices, rescue help and equipment once. Only the chosen group can reach 40',()=>{
 const c=charmParty()
 const testReward=(org,key,score,item,qty)=>{
  c.bond[org]=score-1
  const before=c.bag[item]||0
  assert.ok(claimFeat(c,key))
  assert.equal(c.bag[item]-before,qty)
  assert.ok(!claimFeat(c,key));assert.equal(c.bag[item]-before,qty)
 }
 c.bond.Research=2;assert.equal(expedition(c).supplies,0);claimFeat(c,'family');assert.equal(expedition(c).supplies,2)
 c.bond.Rescue=2
 const cost=price(c,'Potion')
 claimFeat(c,'safe');assert.ok(price(c,'Potion')<cost);assert.equal(standing(c,'Rescue'),1)
 c.bond.League=2
 const gear=price(c,'Expert Belt')
 claimFeat(c,'tactics');assert.ok(price(c,'Expert Belt')<gear)
 testReward('Research','catalogue',15,'Ultra Ball',5)
 testReward('Research','habitat',25,'Quick Ball',5)
 testReward('Rescue','freed',8,'Revive',3)
 c.bond.Rescue=14
 assert.equal(guestFor(c,{objective:'rescue'}),null)
 assert.ok(claimFeat(c,'intercept'));assert.equal(guestFor(c,{objective:'rescue'}),83)
 testReward('League','flawless',8,'Eviolite',1)
 testReward('League','higher',15,'Wise Glasses',1)
 testReward('League','rematch',25,'Shell Bell',1)
 for(const group of groups){
  const team=atSilph(group)
  for(const [org,key,item,qty] of [['Research','family','Ultra Ball',10],['Rescue','safe','Revive',5],['League','higher','Metronome',1]]){
   if(org==='Research')clear(team,'legend146a',options)
   const id=org==='Research'?'legend':key
   team.bond[org]=39
   const n=team.bag[item]||0
   assert.equal(!!claimFeat(team,id),group===org)
   assert.equal(team.bond[org],group===org?40:39)
   assert.equal((team.bag[item]||0)-n,group===org?qty:0)
  }
  verify(team)
 }
})

test('Saved rank notices keep distinct benefits and count each item once on the result screen',()=>{
 const notice='Recognized Trainer · An Eviolite'
 const saved=Object.freeze(['League +2',notice,'Eviolite'])
 assert.deepEqual(rewardLines(saved),['League +2','Recognized Trainer','Eviolite ×1'])
 assert.deepEqual(rewardLines([notice]),[notice])
 assert.deepEqual(rewardLines(['League +2',notice,'Eviolite','Eviolite','5 × Ultra Ball','Journal · 1 new milestone','Ultra Ball']),
  ['League +2','Recognized Trainer','Eviolite ×2','Ultra Ball ×6','Journal · 1 new milestone'])
})
test('Every rank label and entire item pack is awarded at exactly the announced score, even when crossing two ranks together',()=>{
 const goods={
  Research:[{},{},{'Ultra Ball':5},{'Quick Ball':5},{'Catching Charm':1,'Ultra Ball':10}],
  Rescue:[{},{Revive:3},{},{'Full Restore':4},{'Full Restore':5,Revive:5}],
  League:[{},{'Eviolite':1},{'Muscle Band':1,'Wise Glasses':1},{'Expert Belt':1,'Shell Bell':1},{'Metronome':1,'Choice Scarf':1,Leftovers:1}]
 }
 assert.deepEqual(rankAt,[3,8,15,25,40])
 for(const org of groups){
  const c=atSilph(org)
  for(const [i,n] of rankAt.entries()){
   c.bond[org]=n-2
   const message={extras:[]},before={...c.bag}
   assert.equal(grant(c,org,1,message),1)
   assert.deepEqual(message.extras,[org+' +1'])
   assert.deepEqual(c.bag,before)
   assert.equal(grant(c,org,1,message),1)
   const expected=goods[org][i]
   for(const [item,qty] of Object.entries(expected))before[item]=(before[item]||0)+qty
   assert.deepEqual(c.bag,before)
   assert.equal(message.extras[2],ranks[org][i]+' · '+benefits[org][i])
   const items=Object.entries(expected),lines=rewardLines(message.extras)
   assert.equal(lines[2],items.length===1?ranks[org][i]:message.extras[2])
   assert.deepEqual(lines.slice(3).sort(),items.map(([k,n])=>k+' ×'+n).sort())
   const back=reload(c)
   assert.equal(standing(back,org),i+1)
   assert.deepEqual(back.bag,before)
   const next={extras:[]}
   assert.equal(grant(back,org,1,next),i<4?1:0)
   assert.deepEqual(next.extras,i<4?[org+' +1']:[])
   assert.deepEqual(back.bag,before)
  }
  c.bond[org]=14
  const both={extras:[]},before={...c.bag}
  assert.equal(grant(c,org,11,both),11)
  for(const i of [2,3]){
   assert.ok(both.extras.includes(ranks[org][i]+' · '+benefits[org][i]))
   for(const [item,qty] of Object.entries(goods[org][i]))before[item]=(before[item]||0)+qty
  }
  assert.deepEqual(c.bag,before)
 }
})

test('One stable Silph request changes speaker, objective, equipment and encounter after a commitment. The other two branches remain inaccessible',()=>{
 const early=fieldParty(11)
 for(const key of rocketRoute)clear(early,key,options)
 assert.match(unmet(early,catalogByKey.silphTest),/4 Badge/)
 for(const org of groups){
  const c=atSilph(org),s=signals[org]
  for(const id of signals.Research.enemy)assert.equal(partnerSources(c,id).special,org==='Research'?'silphTest':'')
  visit(c,'silph')
  const n=c.bag[s.gift]||0
  const {b,q}=clear(c,'silphTest')
  assert.equal(q.title,s.title);assert.equal(b.weather,s.weather);assert.equal(b.objective,s.objective)
  assert.deepEqual(fieldLines(q,c).at(-1),[s.speaker,s.line])
  assert.equal(b.units.some(u=>u.escort&&u.id===113),org==='Rescue')
  assert.equal(b.units.filter(v=>v.wild).length,org==='Research'?3:0)
  assert.equal(c.bag[s.gift],n+1)
  assert.ok(complete(reload(c),'silphTest'));assert.equal(unmet(c,q),'Complete')
  for(const id of signals.Research.enemy)assert.equal(partnerSources(c,id).special,'')
 }
})

test('Rescue counts each partner once, including full-HP ailments and fainted partners with conditions',()=>{
 const c=atSilph('Rescue')
 visit(c,'silph')
 for(const id of [16,19,133])helper(c,id)
 const team=party(c),stored=c.box.at(-1)
 assert.equal(team.length,6)
 assert.ok(!team.includes(stored))
 stored.condition=.5
 function check(summary,disabled=false){
  const before=structuredClone(c)
  let shown
  milestoneAction({c,home:true,dialog:(id,title,text,options)=>{shown={id,text,foot:options.foot}}},'rescueCall')
  assert.equal(shown.id,'rescueCall')
  assert.ok(shown.text.includes('<p>'+summary+'</p>'),shown.text)
  assert.doesNotMatch(shown.text,/ready to battle/)
  assert.equal(shown.foot.includes('disabled'),disabled)
  assert.deepEqual(c,before)
  verify(c)
 }
 check('Your whole party is healthy.',true)
 team[0].fieldAilments={poison:1}
 check('1 of 6 needs care.')
 team[0].condition=0
 check('1 of 6 needs care after fainting.')
 team[2].condition=0;team[2].fieldAilments={burn:1}
 team[1].condition=.05;team[3].condition=.8
 check('4 of 6 need care, including 2 who fainted.')
 const {day,hour,coins}=c
 assert.equal(fieldCall(c),4)
 assert.deepEqual([c.day,c.hour,c.coins,c.rescueDay,stored.condition],[day,hour,coins,day,.5])
 assert.equal(fieldCall(c),false)
 visit(c,'saffron')
 assert.match(centrePanel(c),/1 Pokémon needs care\..*That includes 1 in the PC\./)
 assert.equal(healAtCentre(c),1)
 assert.match(centrePanel(c),/Your Pokémon are at full health/)
 verify(c)
})

test('Research receiver fills a slow absent trail on victory. Rescue care affects only the field party, at most once per day',()=>{
 for(const org of groups){
  const c=atSilph(org)
  visit(c,'forest')
  c.order.pop()
  const other=c.box.find((_,i)=>!c.order.includes(i))
  other.condition=.2
  assert.equal(fieldCall(c),false)
  const first=party(c)[0];first.condition=0;first.fieldAilments={poison:1}
  const t=c.hour
  assert.equal(!!fieldCall(c),org==='Rescue')
  assert.equal(first.condition??1,org==='Rescue'?1:0)
  assert.equal(other.condition,.2);assert.equal(c.hour,t)
  if(org==='Rescue'){
   assert.ok(!first.fieldAilments)
   first.condition=.8
   assert.ok(!fieldCall(reload(c)))
   advance(c,24);assert.ok(fieldCallAvailable(c));assert.ok(fieldCall(c))
   visit(c,'viridian');advance(c,24);first.condition=.8
   assert.ok(!fieldCall(c));visit(c,'forest')
  }else{
   delete first.condition;delete first.fieldAilments
   const bad=structuredClone(c);bad.rescueDay=c.day
   assert.ok(!restoreSave(save(bad)))
  }
  const id=localPool(whereabouts(c)).find(i=>!expedition(c).enemy.includes(i))
  pinTrail(c,id)
  const q=expedition(c)
  assert.equal(q.trail,id)
  assert.equal(/Silph receiver/.test(trailForecast(c,q,2)),org==='Research')
  resolveTrail(c,{units:[{side:0,speed:10,deployed:true}]},q,[])
  assert.equal(progress(c,id),org==='Research'?2:1)
  verify(c)
 }
})

test('League invitational is optional, retains the selected team, suspends between rounds and pays just once per championship',()=>{
 for(const org of groups.slice(0,2))assert.equal(newRun(atSilph(org),'tournament',false,true),undefined)
 for(const invite of [false,true])for(const rental of [false,true]){
  const c=atSilph('League'),coins=c.coins,p=structuredClone(party(c)),standing=c.bond.League
  let run=newRun(c,'tournament',rental,invite)
  const seen=[]
  for(let i=0;i<4;i++){
   const ctx={kind:'tournament',run},q=stageFor(run),b=runBattle(run)
   assert.equal(q.level,(invite?37:20)+i*2)
   assert.ok(run.squad.every(m=>m.level===(invite?40:25)))
   assert.equal(b.weather,q.weather)
   if(invite){
    assert.ok(!restoreSave(save(atSilph('Research'),b,ctx)))
    const bad=structuredClone(ctx)
    bad.run.squad[0].level=25
    assert.ok(!restoreSave(save(c,b,bad)))
   }
   seen.push(q.speaker);verify(c,b,ctx)
   const stale=structuredClone(b)
   b.end='win'
   const r=prizeFor(c,b,ctx)
   assert.equal(prizeFor(c,b,ctx),r)
   verify(c,b,ctx)
   const d=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
   run=d.b.reward.next
   if(i<3){assert.equal(c.coins,coins);assert.equal(!!run.invite,invite)}
   else{
    stale.end='win';assert.match(prizeFor(c,stale,ctx).text,/closed/)
    assert.equal(c.coins,coins+(invite?350:200))
    assert.equal(c.arenas,1);assert.equal(c.bond.League,standing+3)
   }
  }
  assert.equal(new Set(seen).size,4)
  assert.deepEqual(party(c),p)
 }
})

test('All three bird stories have four stages and require two wins, with a championship in between. People recognize other local victories',()=>{
 const c=atSilph('Research')
 clear(c,'warden',options)
 assert.equal(birdSignal(c,'viridian'),undefined)
 for(const s of birdSignals){
  for(const place of s.approach)assert.equal(birdSignal(c,place).stage,'near')
  assert.equal(birdSignal(c,s.home).stage,'here')
  clear(c,'legend'+s.id+'a')
  assert.equal(birdSignal(reload(c),s.home).stage,'later');assert.ok(!c.caught.includes(s.id))
  assert.match(unmet(c,catalogByKey['legend'+s.id+'b']),/Champion/)
 }
 visit(c,'indigo')
 champion(c)
 for(const s of birdSignals){
  clear(c,'legend'+s.id+'b')
  assert.equal(birdSignal(reload(c),s.home).stage,'end');assert.equal(c.box.filter(m=>m.id===s.id).length,1)
 }
 assert.match(fieldLines(missionAt(c,catalogByKey.gym3),c).at(-1)[1],/Blaine/)
 clear(c,'viridian1')
 assert.match(fieldLines(missionAt(c,catalogByKey.viridian2),c).at(-1)[1],/medicine/)
})
