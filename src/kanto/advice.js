import {canBringBalls,freeSpaces} from '../capacity.js'
import {battleStat} from '../battle-stats.js'
import {modelId} from '../forms.js'
import {readMoves,typeReading} from '../move-reading.js'
import {coverageRescue} from './recovery.js'
import {caseReport,pausedStep,nextTrip} from './check-in.js'
import {battleStep,turnTip} from './battle-advice.js'
import {catchSubject,liveCatchTip,outingTip} from './catch-help.js'
import {trailSteps} from './trail-help.js'
import {list} from './wording.js'
import {expedition} from '../campaign.js'
import {types,moves,fixedDamage} from '../rules.js'
import {species,canEvolve,derive,getLearn} from '../roster.js'
import {active,actions,alive,effectiveness,switchPlan,reserves} from '../combat.js'
import {guardianProgress,guardians} from '../collection.js'
import {progress,trailGoal} from '../trails.js'
import {complete,requests,catalogByKey} from '../story.js'
import {wildUnlock} from './populations.js'
import {landmarks,atEnd,atPlace} from './atlas.js'
import {access,trailTo,leagueHint,gateFor} from './travel.js'
import {capFor,investigation,goalOptions,leagueNext,standing,ranks,rankAt,unmet,worldOpen,missionAt,currentStep,nextStep,gymHint} from './progress.js'
import {partnerSources,habitatPlan} from './sources.js'

// Return one small piece of advice and, when relevant, a place or mission.
// Never book a wild encounter, grant progress or spend the campaign RNG here.
export const topics={
 Types:'Type matchups',Evolution:'Evolution',Moves:'Moves and stats',Tracking:'Finding partners',
 Tactics:'Using the field',Research:'Research and Rescue',Legendary:'Legendary discoveries'
}
function pointTo(c,q,text){
 const step=nextStep(c,q)
 if(step?.helper)return {place:step.place,text:text+' '+step.hint}
 if(step?.gyms)return {gyms:true,text:text+' '+gymHint(c)}
 if(step?.league||q.key==='summit'&&leagueNext(c))return {place:'indigo',text}
 return {q:step?.q||q,text}
}
function track(c,s,team,b,u){
 if(b?.units){
  const tip=liveCatchTip(b,u,s.id,c)
  if(tip)return {text:tip}
  if(b.objective==='boss'&&b.units.find(v=>v.uid===b.mark)?.id===s.id)return {text:battleStep(b)}
  if(b.units.some(v=>v.side&&v.id===s.id))return {text:s.name+' isn’t a wild target you can catch here. Check its Pokédex page for other ways to find it.'}
 }
 if(guardians.includes(s.id))return trial(c,s.id)
 const {from,how,wild,remaining,first,study,special,jobs,tower}=partnerSources(c,s.id)
 const unlock=wildUnlock(c,s.id)
 if(special){
  const event=missionAt(c,catalogByKey[special])
  const line=special==='flute'?(complete(c,'fuji')?'Use the Poké Flute on Route 12.':'Help Mr. Fuji in Pokémon Tower, then use his Poké Flute on Route 12.'):'Join my rooftop survey at Silph Co.'
  const catchTip=canBringBalls(c,event)?'You can catch '+s.name+' during “'+event.title+'”.':
   !freeSpaces(c)?'Make room in PC Storage before trying to catch '+s.name+'.':
    'Get Poké Balls at a Poké Mart before trying to catch '+s.name+'.'
  return pointTo(c,event,line+' '+catchTip+(unlock?' Regular wild encounters unlock '+unlock+'.':''))
 }
 if(wild.length){
  const {place:p,when,access:route}=habitatPlan(c,s.id,wild)
  const place=p.id,known=progress(c,s.id)
  const hint=c.trail!==s.id?'Select Track in its Pokédex entry.':
   c.place===place&&c.hunt&&expedition(c)?.enemy.includes(s.id)?'You’ve already found one in the group here!':
   known>=trailGoal?'Your clues guarantee a sighting in the next new group.':
   trailSteps(c,known)
  const alternate=from?'You can also evolve '+from.name+(how.startsWith('Level ')?' at Lv. '+how.slice(6):' with a '+how)+'.':'You can pin this for later.'
  const where='You can find '+s.name+' '+atEnd(p)
  const tip=b||c.league?'Look for a wild group after the '+(c.league?'League challenge.':'battle.'):outingTip(c,s,team)
  const intro=where+' '+(when?'Wild encounters unlock '+when+'.':route?'':hint)
  const notes=[]
  const teacher=route&&worldOpen(c)&&!c.league?gateFor(c,p):null
  if(route)notes.push(['MapPin','Getting there',route])
  if(when)notes.push(['Sparkles',from?'Evolution':'Tracking',alternate])
  if(!when&&!route)notes.push(['Ball','Catch tip',tip])
  return {place,teacher:teacher?.key,notes,intro:intro.trim(),text:[intro.trim(),...notes.map(n=>n[2])].join(' ')}

 }
 if(study){
  if(!c.familyStudy)return {place:'pallet',text:'Start my repeatable study '+(c.place==='pallet'?'here ':'')+'in Pallet Town. Win expeditions in two wild habitats for another Eevee.'}
  if(c.familyStudy.length===2)return {place:'pallet',text:freeSpaces(c)?
   'Your two reports are in! '+(c.place==='pallet'?'Collect Eevee here in Pallet Town.':'Return to Pallet Town to collect Eevee.'):
   'Your reports are in! Make room in PC Storage before you collect Eevee in Pallet Town.'}
  return {text:c.familyStudy.length?'You’ve studied '+landmarks[c.familyStudy[0]].name+'. Win an expedition in one more habitat for Eevee.':
   'Win expeditions in two different habitats. Then bring your notes to Pallet Town for Eevee.'}
 }
 const job=remaining[0]
 if(job?.pick&&complete(c,job))return {text:freeSpaces(c)?
  'You won “'+job.title+'”! Choose '+s.name+' on the reward screen to bring it home.':
  'Make room in PC Storage before you choose a partner from “'+job.title+'”.'}
 if(job)return pointTo(c,job,'Look for '+s.name+' in “'+job.title+'” '+atEnd(landmarks[job.place])+' '+(unmet(c,job)||'This request can bring a new partner into your party or PC.'))
 if(from)return {text:'Raise '+from.name+' to get '+s.name+'. The requirement is '+how+'. Look under Evolution in the Pokédex for the whole family.'}
 if(s.id===133)return pointTo(c,catalogByKey.summit,'You’ve finished all four Eevee requests! Become Champion to unlock my repeatable study in Pallet Town.')
 const lab=first?s.name+' was the partner you chose at my lab. ':''
 const source=jobs.find(q=>complete(c,q))
 const past=source?'You’ve already earned '+s.name+' from “'+source.title+'”. ':lab
 if(first)return {text:past+'Its entry stays registered even after evolution.'}
 return {text:past+(tower.length?'You might meet another '+s.name+' in the Battle Tower. Only recruited partners can join you after floor 12.':s.name+' doesn’t leave wild tracks. Check its Pokédex entry for the source.')}
}
function trial(c,id,general=false){
 const {trials,wins}=guardianProgress(c,id),name=species[id].name
 if(wins===2)return {text:name+' trusts you. Both encounters are complete and the Pokédex records it as Caught.'}
 const q=trials[wins],p=landmarks[q.place]
 if(wins===1&&!c.ending)return {text:'You have '+name+'’s respect. After you become Champion, return to '+p.name+' for a tougher battle. Win again to earn its trust.'}
 const next=wins?'Win the return battle to recruit it. Watch for both field effects.':'The first victory earns respect. The second earns trust and a new partner.'
 const lock=unmet(c,q)||access(c,p.id)
 if(lock&&id>=150)return pointTo(c,q,'Follow my research assignments. I’ll share the next clue when we’ve checked the evidence. '+lock)
 const sighting=general&&!wins&&!c.seen.includes(id)?'I’ve heard about an unusual Pokémon':'Look for '+name
 return pointTo(c,q,sighting+' '+atEnd(p)+' '+(lock&&!lock.startsWith('Find a partner')?lock+' ':'')+next)
}
function typeHint(s,team,form=s){
 // A grounded Pokémon still has its original types. Read the field unit
 // to apply Smack Down and the active Ability just as the forecast does.
 const chart=types.map(type=>[type,effectiveness({type,p:1},form)])
 const weak=chart.filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1])
 const immune=chart.filter(([,n])=>n===0)
 const ground=form.status?.grounded&&!effectiveness({type:'Ground',p:1},s)?
  'Thanks to Smack Down, Ground attacks can hit '+s.name+' for now. ':''
 const tip=ground+(weak.length?s.name+' is weak to '+list(weak.map(a=>a[0]))+'. ':s.name+' has no type weakness. ')
 const stop=immune.length?list(immune.map(a=>a[0]))+' attacks won’t hurt '+s.name+'. ':''
 if(!team)return tip+stop
 for(const [type] of weak)for(const mon of team){
  if(mon.fieldAilments?.sleep)continue
  const move=mon.moves?.find(k=>moves[k]?.p>0&&moves[k].type===type&&!fixedDamage(moves[k])&&effectiveness(moves[k],s)>1)
  if(move)return tip+stop+'Against '+s.name+', try '+(mon.nickname||species[mon.id].name)+'’s '+move+'. Check for Super Effective in the preview.'
 }
 return tip+stop+'Check your move previews. Super Effective hits harder, Resisted hits for less and Immune means no damage.'
}
// The party in storage cannot tell us who is on the field, fainted,
// transformed, out of EP, or standing in the path of a spread move.
// Use the same target and safe preview the Moves panel can offer now.
function liveHint(b,u,id,topic){
 if(!b?.units||!u?.hp||b.end||b.replacement||u.status.recharge||u.side||u.npc||u.reserve||active(b)!==u)return
 const focus=alive(b).find(v=>v.side&&modelId(v)===id)
 if(id&&(!focus||topic==='Moves'))return
 const read=readMoves(b,focus?.uid,false)
 if(!read)return
 const {v,best}=read,source=modelId(u),target=modelId(v)
 const label=topic==='Types'?target:source
 const intro=topic==='Types'?typeHint(species[target],null,v):u.transformed?u.name+' has taken '+species[source].name+'’s form. ':''
 if(!best){
  const note=actions(u,b).some(m=>m.effect==='copy')?'Transform copies a partner or rival until you recall your Pokémon. ':
   b.objective==='capture'?'Keep your target standing for the catch. ':''
  return fieldAnswer(label,intro,note+'I don’t see a safe hit on '+v.name+' from here. Check range, energy and nearby partners in Moves.')
 }
 const {m,hit,mult}=best
 const special=m.category==='Special'
 const numbers=special?'Sp. Atk '+battleStat(u,'spAttack')+' against Sp. Def '+battleStat(v,'spDefense'):
  'Attack '+battleStat(u,'attack')+' against Defense '+battleStat(v,'defense')
 const detail=fixedDamage(m)?'Fixed damage · based on Lv. '+u.level:topic==='Moves'?m.category+' · '+numbers:typeReading(m,mult,hit)
 const timing=m.recharge?' You’ll have to sit out the next turn.':m.delay?' This charges first, so the target may move.':m.effect==='struggle'?' Watch the recoil.':''
 const preview={actor:u.uid,turn:b.time,foe:v.uid,move:m.name,aim:best.aim,damage:-hit.delta}
 return {...fieldAnswer(label,intro,u.name+'’s '+m.name+' could take '+(-hit.delta)+' HP from '+v.name+'. '+detail+'.'+timing),preview}
}
function fieldAnswer(species,intro,line){
 const paragraphs=[intro.trim(),line].filter(Boolean)
 return {species,paragraphs,text:paragraphs.join(' ')}
}
function evolution(c,s,m){
 if(s.id===132)return 'Ditto doesn’t evolve in Kanto. Its only move is Transform. Try copying a different Pokémon in battle!'
 if(!s.evolutions.length)return s.name+(s.parent?' is fully evolved.':' doesn’t evolve in Kanto.')+' You can still adjust its training, moves and held item.'
 const options=s.evolutions.map(e=>{
  const [to,method,v]=e
  if(m&&canEvolve(m,e,c))return species[to].name+' is available now'+(method==='Item'?' with a '+v:'')+'.'
  if(method==='Item')return 'Use a '+v+' to evolve it into '+species[to].name+'.'
  // Kanto uses levels and items. Badges raise the level cap, but a Badge
  // or a particular hour is never itself an evolution requirement here.
  return 'It can evolve into '+species[to].name+' at Lv. '+v+'.'+(v>capFor(c)?' Earn another Badge to raise your training limit.':'')
 })
 const head=m?s.name+' is Lv. '+m.level+'. ':''
 return head+options.join(' ')+' Check Gear & evolution in Party to review the change.'
}
function training(s,m,canEdit){
 const learned=m&&getLearn(m)
 const count=m?'Your '+s.name+' knows '+learned.length+(learned.length===1?' move. ':' moves. '):''
 if(s.id===132)return count+'Transform lets Ditto copy an ally or a foe. Returning to the ball restores Ditto.'
 const pair=m?derive(m):null
 const names=m?m.moves:s.learn
 const attacks=names.map(k=>moves[k]).filter(a=>a?.p>0)
 const hit=attacks[0]
 const physical=hit?.category==='Physical'
 const attack=physical?'Attack':'Sp. Atk',defense=physical?'Defense':'Sp. Def'
 const example=hit&&fixedDamage(hit)?hit.name+' deals fixed damage equal to the user’s level. Ghost types are immune. ':
  hit?hit.name+' is '+hit.category+'. It uses '+attack+(pair?' ('+pair[physical?'attack':'spAttack']+')':'')+' against '+defense+'. ':''
 const reminder=m&&canEdit?count+'Equip up to four. ':count
 if(m&&!attacks.some(a=>a.name!=='False Swipe')){
  const attack=canEdit&&learned.find(k=>moves[k].p>0&&k!=='False Swipe')
  const limit=hit?'False Swipe always leaves at least 1 HP. ':'The moves you have equipped can’t deal direct damage. '
  return example+reminder+limit+(attack?'The Move Reminder can teach '+attack+' for free.':'Have a teammate ready to attack.')
 }
 return (example+reminder).trim()
}
function assignments(c){
 const todo=requests.map(q=>q.key==='silphTest'?missionAt(c,q):q).filter(q=>(q.org==='Research'||q.org==='Rescue')&&!q.edict&&!unmet(c,q))
 const q=todo.map(q=>({q,trip:trailTo(c,q.place)})).filter(row=>!row.trip.blocked)
  .sort((a,b)=>a.trip.steps.length-b.trip.steps.length)[0]?.q
 if(!q)return {text:'You’ve cleared the available jobs. Check the journal for upcoming requests. Every town recognizes you after three local jobs.'}
 const n=standing(c,q.org),points=c.bond[q.org]
 const cap=c.commitment===q.org?5:4
 const tip=n<cap?'You need '+(rankAt[n]-points)+' more reputation to reach '+ranks[q.org][n]+'.':
  c.commitment?'You’ve reached your highest available '+q.org+' rank.':'Only the group you choose at Silph Co. can reach rank five.'
 return {q,text:'Try “'+q.title+'” '+atPlace(landmarks[q.place])+' for '+q.org+'. '+tip+' Three local requests earn a town’s permanent benefit.'}
}
export function adviceFor(c,topic,{id,b,actor}={}){
 if(b?.units){
  if(b.end)return {text:'Check the battle results, '+(c.trainer?.name||'Trainer')+'. Which moves helped your partners the most?'}
  actor=active(b)
  if(b.replacement&&(!topic||topic==='Tactics'||topic==='Journey'))return {text:turnTip(b)+' Choose a healthy partner to take the empty spot.'}
  if(!topic||topic==='Tactics'){
   const tip=coverageRescue(b,actor)
   if(tip)return {text:tip.text}
  }
  if(topic==='Research'||topic==='Legendary'||!topic||topic==='Journey'){
   const here=topic==='Legendary'&&b.objective!=='boss'?'We can look for legendary clues after this battle. ':topic==='Research'?'Keep your notes for after this battle. ':''
   return {text:here+battleStep(b)}
  }
 }
 if(b&&!b.units&&(!topic||topic==='Journey')){
  const lead=actor?.name?actor.name+' is up. ':''
  return {text:lead+'Check the turn order before choosing a move.'}
 }
 if(!b&&(!topic||['Journey','Legendary','Research'].includes(topic))){
  const hold=pausedStep(c)
  if(hold)return {text:hold}
  if(c.league)return {text:c.league.n===4?'Just one battle left! Check your team’s HP and remaining supplies.':
   'Match '+(c.league.n+1)+' of 5 is next. Save between wins. '+(c.league.rematch?
    'Your recovery kit has to last through all five matches.':'Use medicine from your Bag to get ready for the next match.')}
 }
 const squad=c.league?.squad||c.order.map(i=>c.box[i])
 const team=squad.filter(m=>m.condition!==0)
 const lead=team[0]||squad[0]
 if(topic==='Types'||topic==='Moves'){
  const advice=liveHint(b,actor,id,topic)
  if(advice)return advice
 }
 const name=c.trainer?.name||'Trainer'
 const tracked=topic==='Tracking'&&b?.units&&catchSubject(b,b.objective==='capture'||b.trailUid!=null?undefined:c.trail)
 const focus=species[id]?id:topic==='Tracking'?(tracked?.id||c.trail||lead.id):actor?.id||lead.id
 const s=species[focus],m=team.find(v=>v.id===focus)||c.box.find(v=>v.id===focus)
 switch(topic){
  case 'Types':{
   const form=b?.units&&!b.end&&alive(b).find(v=>id?modelId(v)===id:v===actor)
   const current=form?species[modelId(form)]:s
   return {text:typeHint(current,b?.units?[]:team,form||current),species:current.id}
  }
  case 'Evolution':return {text:evolution(c,s,m),species:focus}
  case 'Moves':return {text:training(s,m,!b&&!c.league&&worldOpen(c)),species:focus}
  case 'Tracking':return {...track(c,s,team,b,actor),species:focus}
  case 'Research':return assignments(c)
  case 'Legendary':{
   const order=guardians.filter(k=>guardianProgress(c,k).wins<2)
   const next=order.find(k=>{
    const {trials,wins}=guardianProgress(c,k)
    return !unmet(c,trials[wins])&&!access(c,trials[wins].place)
   })
   if(guardians.includes(id))return trial(c,id)
   if(!order.length)return {text:'All five legendary Pokémon trust you! You can see both victories in each Pokédex entry.'}
   return trial(c,next||order[0],true)
  }
  case 'Tactics':{
   if(b?.units){
    if(b.objective==='capture'){
     const target=b.units.find(v=>v.uid===b.mark)
     const tip=target&&liveCatchTip(b,actor,target.id,c)
     if(tip)return {text:tip}
    }
    if(b.tutorial||b.pairDrill)return {text:battleStep(b)}
   }
   const forecast=b?.weather==='Rain'?'Rain strengthens Water and weakens Fire. ':b?.weather==='Sun'?'Sunlight strengthens Fire. Solar Beam fires immediately. ':''
   const low=actor&&!actor.side&&!actor.npc&&actor.energy<=1
   const canSwap=low&&b?.units&&reserves(b,actor).some(v=>switchPlan(b,actor,v)?.reason==='')
   const hint=canSwap?'Recall '+actor.name+' to recover energy. Switching takes a turn. ':low?'Waiting restores energy. Check your next turn before you attack. ':b?.units?turnTip(b)+' ':'Preview a blue tile to check high ground and enemy reach. '
   return {text:forecast+hint+'Read the numbers over every target before you confirm. Keep partners close for protection, but watch for attacks that hit the whole group.'}
  }
 }
 if(!worldOpen(c)){
  if(!complete(c,'duel'))return {text:'You and your rival each have one partner. In this practice battle, the first Pokémon down to half HP rests.'}
  if(!complete(c,'catch'))return {text:'Look for Pidgey on Route 1. We’ll practice catching a partner together.'}
  if(!complete(c,'catch2'))return {text:c.grassPick?'You chose '+species[c.grassPick].name+'! Check how close you need to be to throw a Poké Ball.':'Pick a trail in the meadow. You can look for the other Pokémon on a later trip.'}
  return {text:'Ready to practice switching? A teammate can rest in its Poké Ball while a partner takes over.'}
 }
 const trip=nextTrip(c)
 if(trip)return trip
 const step=currentStep(c)
 if(step?.helper)return {place:step.place,text:step.hint+' A Pokémon in your PC can help if it can use the technique. No battle slot needed!'}
 if(step?.gyms)return {gyms:true,text:gymHint(c)+' Your Journal will keep your goal pinned while you earn Badges.'}
 if(leagueNext(c)&&!step?.q)return {place:'indigo',text:c.place==='indigo'?'You’re at Indigo Plateau! Heal your team and check your moves. Five wins in a row will make you Champion.':'Your rival is already at the League. Heal your team, check your moves and head to Indigo Plateau. Five wins in a row will make you Champion.'}
 const q=goalOptions(c)[0]
 const intro='Hello, '+name+'! Your training limit is Lv. '+capFor(c)+'. '
 if(!q){
  const pending=Object.values(catalogByKey).find(job=>!complete(c,job))
  if(pending)return {place:pending.place,text:'There’s still a job '+atEnd(landmarks[pending.place])+' '+unmet(c,pending)}
  return {text:'Champion, your field journal is complete. Try a League rematch, take on the Battle Tower or follow a trail through your favorite habitat.'}
 }
 const title=missionAt(c,q).title
 const how=q.key==='gate'?leagueHint(c):q.place===c.place?'You’re in the right place for “'+title+'”.':'Try '+landmarks[q.place].name+' for “'+title+'”.'
 const open=c.badges.length<7&&!c.focus?' '+gymHint(c):''
 const report=c.badges.length===7&&!c.commitment?investigation(c):null
 const why=report&&[...report.next,...report.missing].includes(q)?' '+caseReport(c):''
 return {q,text:intro+how+why+open}
}
