import {validNotice} from './kanto/wild-sense.js'
import {drillValid} from './kanto/drills.js'
import {reportValid} from './battle-report.js'
import {collectionLimit,freeSpaces,setCatchLimit,lessonCatch} from './capacity.js'
// Accept only game state from an imported backup. Optional values are checked
// before rendering a prompt, so a malformed file cannot overwrite a healthy slot.
import {journeyValid} from './kanto/validation.js'
import {landmarks} from './kanto/atlas.js'
import {lasting,legalMovePool} from './kanto/care.js'
import {leagueMatch,restoreLeagueBag,withinLeagueStock} from './kanto/league.js'
import {battleBriefing,contract,missionSeed,need,fieldTeam} from './campaign.js'
import {phaseMessage} from './kanto/legend-rules.js'
export const saveTag={version:4,journey:'kanto-3'}
import {isStat,changes,statLabels,stageLimit,changeStat} from './battle-stats.js'
import {validAssist} from './assists.js'
import {barriers} from './barriers.js'
import {isBerry} from './berries.js'
import {validTrainer,trainerName,firstPartner} from './trainer.js'
import {species,passives,getLearn,maxLevel} from './roster.js'
import {types,skies,moves,balls,statusText,items,gear,natures,terrainRules} from './rules.js'
import {battlefields,regions} from './boards.js'
import {storyline,requests,guilds,choices,bosses} from './story.js'
import {objectives,active,unit,alive,replacements,goalTitle,missionField,opponentIntro} from './combat.js'
import {formStats} from './transform.js'
import {trackable,inHabitat,trailGoal,syncBattleTrail} from './trails.js'
import {guardianProgress} from './collection.js'
import {trailSeed,rareTrail} from './wild-odds.js'
import {riverSteps} from './lesson.js'
import {modes,difficulties} from './challenges.js'
import {originalMember,towerFloors,supplyFloors,suppliesAt,towerStage,towerSeed,towerStock,offersFor,canKeep} from './tower.js'
import {validateMap} from './workshop.js'
const num=(n,min=0,max=1e8)=>Number.isInteger(n)&&n>=min&&n<=max
const list=(a,valid,min=0,max=5000)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(v=>valid(v))
const unique=a=>new Set(a).size===a.length
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const has=(a,k)=>typeof k==='string'&&Object.hasOwn(a,k)
const text=(s,n=2000)=>typeof s==='string'&&s.length<=n
const dex=n=>num(n,1,151)&&!!species[n]
const index=(a,i)=>num(i,0,a.length-1)
const region=i=>index(regions,i)
const bag=d=>plain(d)&&Object.keys(d).every(k=>has(items,k)&&num(d[k]))
const slot=i=>num(i,0,87)
const flags=(o,keys)=>keys.every(k=>o[k]===undefined||typeof o[k]==='boolean')
const deck=ks=>list(ks,k=>has(moves,k),1,4)
const met=info=>!info||plain(info)&&(info.place==null||has(landmarks,info.place))&&num(info.day,1)&&index(battlefields,info.map)&&num(info.level,1,55)&&(info.ball===''||balls.includes(info.ball))&&flags(info,['guardian'])&&
 (info.tower===undefined||num(info.tower,1,12)&&towerFloors[info.tower-1].map===info.map&&!info.ball&&!info.guardian)
const moveCount=Object.keys(moves).length
function validRetained(m){
 if(m.legacy==null)return true
 if(!list(m.legacy,k=>has(moves,k),0,moveCount)||!unique(m.legacy))return false
 const allowed=legalMovePool(m)
 return m.legacy.every(k=>allowed.has(k))
}
const traits=(m,field=false)=>plain(m)&&dex(m.id)&&(field||m.stages===undefined&&m.transformed===undefined&&m.original===undefined&&m.copy===undefined)&&flags(m,['luminous','favorite'])&&met(m.met)&&(m.caughtIn===undefined||balls.includes(m.caughtIn))&&m.form==null&&num(m.level,1,maxLevel)
 &&m.role==null&&m.mastery==null&&m.inherit==null&&natures.includes(m.nature)
 &&list(m.iv,n=>num(n,0,3),6,6)&&list(m.skills,i=>num(i,0,7),0,4)&&m.skills.every((k,i)=>(k>>1)===i)&&deck(m.moves)
 &&(m.fieldAilments===undefined||plain(m.fieldAilments)&&Object.entries(m.fieldAilments).every(([k,n])=>lasting.includes(k)&&num(n,1,99)))
 &&(!m.held||has(gear,m.held))&&num(m.bond,0,100)&&num(m.xp)&&(m.nickname==null||text(m.nickname,15))
 &&(m.condition==null||Number.isFinite(m.condition)&&m.condition>=0&&m.condition<=1)&&validRetained(m)
const statuses=d=>plain(d)&&Object.entries(d).every(([k,n])=>
 has(statusText,k)&&num(n,1,({alert:1,recharge:1,wingedBoots:3,slowSmoke:2,fluffyTail:1,fullHeal:1,sirenSong:1})[k]||99)&&
 (!isStat(k)||!Object.hasOwn(d,changes[k].opposite)))
// Update 41 stored a number of remaining turns under each status key.
// The two signs could never coexist. One old effect is one stage, even
// when its timer says three. Inspect first so invalid saves are untouched.
function validStages(u){
 return u.stages===undefined||!u.reserve&&u.hp>0&&plain(u.stages)&&!Object.keys(u.status).some(isStat)&&
  Object.keys(u.stages).length>0&&Object.entries(u.stages).every(([k,n])=>has(statLabels,k)&&num(n,-stageLimit,stageLimit)&&n!==0)
}
function restoreStages(b){
 for(const u of b.units){
  for(const key of Object.keys(u.status))if(isStat(key)){
   if(u.hp&&!u.reserve&&!b.end)changeStat(u,key)
   delete u.status[key]
  }
  if(u.undo)for(const key of Object.keys(u.undo[3]))if(isStat(key))delete u.undo[3][key]
 }
}
function validTransformation(u){
 const old=u.original
 if(u.transformed===undefined){
  if(u.mode!==species[u.id].mode)return false
  return !old&&u.copy===undefined
 }
 if(!dex(u.transformed)||u.transformed===132||!plain(old)||!u.hp||u.reserve||u.left||u.copy!==undefined||u.role)return false
 const matches=(v,s)=>v.mode===s.mode&&v.passive===s.passive&&Array.isArray(v.types)&&v.types.length===s.types.length&&v.types.every((t,i)=>t===s.types[i])
 return matches(u,species[u.transformed])&&matches(old,species[u.id])&&deck(old.moves)&&old.moves.includes('Transform')&&
  unique(old.moves)&&formStats.every(k=>num(old[k]))&&num(old.speed,1)&&num(old.steps,0,30)&&num(old.jump,0,15)&&
  Object.keys(old).every(k=>formStats.includes(k)||['types','moves','passive','mode'].includes(k))
}
function fighter(u){
 return traits(u,true)&&u.wisp===undefined&&u.wide===undefined&&text(u.name,40)&&u.name.length>0&&validTransformation(u)&&num(u.turns)&&flags(u,['npc','boss','wild','escort','moved','spotted','reserve','deployed','replaced','treated'])&&num(u.uid,1)&&slot(u.i)&&num(u.side,0,1)&&num(u.dir,0,3)&&num(u.hp,0,u.max)&&num(u.max,1)
  &&num(u.cap,1)&&num(u.energy,0,u.cap)&&num(u.attack)&&num(u.defense)&&num(u.spAttack)&&num(u.spDefense)&&num(u.speed,1)&&num(u.at)&&num(u.steps,0,30)&&num(u.jump,0,15)
  &&(u.healChain===undefined||num(u.healChain,1,2))
  &&(u.notice===undefined||u.wild&&plain(u.notice)&&validNotice(u.notice,num,slot))
  &&(u.wildTurn===undefined||u.wild&&plain(u.wildTurn)&&slot(u.wildTurn.from)&&num(u.wildTurn.hp,1,u.max)&&
   num(u.wildTurn.caught,0,6)&&num(u.wildTurn.quiet,0,3)&&flags(u.wildTurn,['built','fled']))
  &&(u.caughtRound===undefined||u.captured&&num(u.caughtRound,1,50)&&typeof u.caughtUnhurt==='boolean')
  &&(u.caughtUnhurt===undefined||u.caughtRound!==undefined)
  &&flags(u,['flash'])&&(u.decoy===undefined||num(u.decoy,1,u.max))&&(u.protectWait===undefined||num(u.protectWait,1,2))
  &&(u.repeat===undefined||plain(u.repeat)&&has(moves,u.repeat.name)&&num(u.repeat.count,1,2))
  &&(u.disabled===undefined||plain(u.disabled)&&has(moves,u.disabled.name)&&num(u.disabled.duration,1,2))
  &&(u.locked===undefined||u.held==='Choice Scarf'&&u.moves.includes(u.locked)&&moves[u.locked].p>0)
  &&(u.seededBy===undefined||num(u.seededBy,1))&&(u.pursuit===undefined||plain(u.pursuit)&&num(u.pursuit.uid,1)&&num(u.pursuit.hit,1))
  &&statuses(u.status)&&validStages(u)&&has(passives,u.passive)&&list(u.types,k=>types.includes(k),1,2)
  &&(u.sashUsed==null||u.sashUsed===true&&u.held===''&&!u.berryUsed)
  &&(u.berryUsed==null||isBerry(u.berryUsed)&&u.held==='')
  &&(!u.undo||Array.isArray(u.undo)&&slot(u.undo[0])&&num(u.undo[1],0,3)&&num(u.undo[2],1,u.max)&&statuses(u.undo[3])&&(!u.undo[4]||list(u.undo[4],v=>text(v)))&&(u.undo[5]==null||isBerry(u.undo[5])&&u.berryUsed===u.undo[5]))
}
function tile(t){
 return t&&slot(t.i)&&num(t.x,0,10)&&num(t.z,0,7)&&t.i===t.z*11+t.x&&num(t.h,0,6)&&has(terrainRules,t.kind)
  &&['','tree','rock','wall','vines'].includes(t.prop)&&(t.wallType===undefined||t.prop==='wall'&&['Ice','Steel'].includes(t.wallType))&&(!t.dry||has(terrainRules,t.dry))&&(!t.thaw||has(terrainRules,t.thaw))
}
function field(b,c){
 if(!b||b.w!==11||b.h!==8||!index(battlefields,b.id)||!region(b.region)||!has(objectives,b.objective)||!skies.includes(b.weather)||!difficulties.includes(b.difficulty))return false
 if(!list(b.units,fighter,2,180)||!active(b)||!unit(b,b.mark)||!unique(b.units.map(v=>v.uid))||!b.end&&!b.replacement&&!active(b).hp)return false
 if(b.end&&b.units.some(u=>u.stages))return false
 if(b.units.some(u=>u.notice&&(!u.side||b.mode!=='Expedition'||unit(b,u.notice.uid)?.side!==0)))return false
 if(b.wishes!==undefined&&(!list(b.wishes,w=>plain(w)&&!!unit(b,w.uid)&&slot(w.i)&&num(w.at,b.time,b.time+50)&&num(w.hp,1,unit(b,w.uid).max),0,88)||
  !unique(b.wishes.map(w=>w.i))||b.wishes.some((w,i)=>i&&w.at<b.wishes[i-1].at)))return false
 if(b.units.some(u=>u.pursuit&&!unit(b,u.pursuit.uid)||u.seededBy&&!unit(b,u.seededBy)))return false
 if(!reportValid(b,{num,plain,has,flags}))return false
 if(b.units.some(u=>u.transformed&&!b.units.some(v=>v!==u&&v.id===u.transformed)))return false
 if(b.fieldLimit!==undefined&&![0,1,2,3].includes(b.fieldLimit))return false
 if(!b.end&&!b.replacement&&active(b).reserve)return false
 // A recovery turn is resolved by the clock. It can't be a player's
 // pending choice, stored in a Poké Ball or restored by Undo.
 if(b.units.some(v=>v.undo?.[3]?.recharge||v.status.recharge&&
   (!v.hp||v.reserve||!b.end&&!b.replacement&&v.uid===b.cur)))return false
 if(b.units.some(u=>u.reserve&&(!b.fieldLimit||u.npc||u.boss||u.escort||!u.hp&&(u.side||u.deployed||u.condition!==0)||u.index==null||!u.wild&&!num(u.restAt,0,b.time))))return false
 if(b.fieldLimit&&[0,1].some(side=>alive(b).filter(v=>v.side===side&&!v.npc&&v.index!=null).length>(side&&(b.wild||b.objective==='boss')?3:b.fieldLimit)))return false
 if(!num(b.cur,1,b.serial)||!num(b.mark,1,b.serial)||!num(b.playerCount,1,6)||b.units.some(u=>u.uid>b.serial))return false
 if(!flags(b,['practice','manual','wild','night'])||b.lightning!=null&&!slot(b.lightning))return false
 if(b.coach!==undefined&&(!plain(b.coach)||!flags(b.coach,['moved','acted','swapped','thrown','quiet','confirmed','placed','weakened','caught','recalled','relay','paired','otherStep','climbed'])))return false
 if(b.lesson!=null&&(!b.practice||!num(b.lesson,0,riverSteps.length)||b.lesson<riverSteps.length&&riverSteps[b.lesson][0]!==active(b).id))return false
 if(!list(b.tiles,tile,88,88)||b.tiles.some((t,i)=>t.i!==i)||!list(b.captured,k=>unit(b,k)?.wild,0,6)||!unique(b.captured)||!bag(b.bag))return false
 if(b.wave!=null&&(!plain(b.wave)||!dex(b.wave.id)||!slot(b.wave.i)||!num(b.wave.level,1,55)||b.wave.round!==b.round+1||!['guard','survive','block','control'].includes(b.objective)
  ||b.wave.round>(b.objective==='control'?3:5)
  ||!b.units.some(u=>u.side&&!u.npc&&u.index!=null&&u.id===b.wave.id&&u.level===b.wave.level)))return false
 if(b.units.some(v=>!validAssist(b,v)))return false
 if(!list(b.casts,c=>c&&unit(b,c.uid)&&!unit(b,c.uid).reserve&&slot(c.i)&&has(moves,c.name)&&moves[c.name].delay>0&&num(c.at)&&
  (c.stayPut===undefined||c.stayPut===true&&moves[c.name].effect==='dash'))||!list(b.log,t=>text(t),0,160))return false
 if(b.catchEdition!==1)return false
 if(!num(b.time)||!num(b.nextRound,1)||!num(b.round,1,50)||!num(b.serial,1)||!num(b.level,1,55)||!num(b.seed,0,4294967295))return false
 if(!text(b.name)||!text(b.label)||!text(b.mode,40)||!text(b.desc)||!num(b.progress)||!num(b.goalHP))return false
 if(b.rescue!==undefined){
  const r=b.rescue,v=b.units.find(u=>u.escort)
  if(!r||b.objective!=='rescue'||!num(r.id,1,151)||!slot(r.seal))return false
  if(r.uid===undefined){if(v||b.goal!==r.seal)return false}
  else if(!v||!v.npc||v.side||v.uid!==r.uid||v.id!==r.id||b.goal===r.seal||b.units.filter(a=>a.escort).length!==1)return false
 }
 if(b.barrier!==undefined&&(!has(barriers,b.barrier)||b.objective!=='siege'||b.goalSide!==1||b.goalMax!==70+b.level*3||!num(b.goalHP,0,b.goalMax)))return false
 if(b.goal!=null&&!slot(b.goal)||['guard','block','escort','escape','sneak','rescue','siege','control'].includes(b.objective)&&!slot(b.goal))return false
 if(b.replacement!==undefined&&(!num(b.replacement,1,b.serial)||b.end||b.practice||b.lesson!=null||replacements(b).length<2))return false
 if(b.edict&&!has(bosses,b.edict)||b.end&&!['loss','win','escaped'].includes(b.end))return false
 if(b.firstEdict!==undefined&&(!has(bosses,b.firstEdict)||b.objective!=='boss'||b.firstEdict===b.edict||
  bosses[b.firstEdict][0]!==bosses[b.edict]?.[0]||unit(b,b.mark).id!==bosses[b.firstEdict][0]))return false
 if(b.end==='escaped'){
  const r=b.reward
  if(!r||r.coins!==0||r.xp!==0||r.growth?.length!==0||r.arrivals?.length!==b.captured.length||!unique(b.captured))return false
  if(b.captured.some((uid,j)=>{
   const v=unit(b,uid),m=c.box[r.arrivals[j]?.index]
   return !v?.wild||!v.side||!v.captured||v.hp||!m||v.id!==m.id||m.met?.ball!==(v.caughtIn||'')
  }))return false
 }
 if(b.reward){
  const r=b.reward
  if(!b.end||!plain(r)||r.next&&!run(r.next))return false
  if(['respect','guardian','text'].some(k=>r[k]!==undefined&&!text(r[k])))return false
  for(const key of ['extras','names','gained','learned','mastered'])if(r[key]&&!list(r[key],s=>text(s)))return false
  if(r.growth!==undefined&&!list(r.growth,g=>plain(g)&&index(c.box,g.index)&&num(g.from,1,maxLevel)&&num(g.xp)&&num(g.choices,0,4)&&list(g.moves,k=>has(moves,k),0,50),0,6))return false
  if(r.arrivals!==undefined&&!list(r.arrivals,g=>plain(g)&&index(c.box,g.index)&&typeof g.first==='boolean',0,180))return false
  if(!unique([...(r.growth||[]),...(r.arrivals||[])].map(g=>g.index)))return false
  if(r.xp!=null&&!num(r.xp)||r.coins!=null&&!num(r.coins))return false
 }
 return true
}
function towerRun(r){
 if(r.kind!=='tower'||r.format!==2||r.limit!==12||!num(r.n,0,12)||!num(r.seed,0,4294967295)||!num(r.attempt,1)||
  typeof r.charm!=='boolean'||!list(r.squad,traits,2,6)||!bag(r.pack)||!list(r.locker,k=>text(k,30),0,3))return false
 const phases=r.n===12?['recruit','prize','claimed']:r.n===0?['ready']:supplyFloors.includes(r.n)?['recruit','supply','ready']:['recruit','ready']
 if(!phases.includes(r.phase))return false
 const given=supplyFloors.filter(n=>n<r.n||n===r.n&&r.phase==='ready')
 if(!list(r.gifts,k=>text(k,30),given.length,given.length)||r.gifts.some((k,i)=>!suppliesAt(r,given[i]).includes(k)))return false
 const owned=r.gifts.filter(k=>k!=='Revive')
 const limits={...towerStock,Revive:towerStock.Revive+r.gifts.length-owned.length}
 if(Object.keys(r.pack).length!==Object.keys(limits).length||Object.entries(r.pack).some(([k,v])=>!has(limits,k)||v>limits[k]))return false
 // A discarded holder returns gear. No item may be equipped twice, even
 // when the same reward was offered at multiple supply stops.
 for(const item of [...r.locker,...r.squad.map(m=>m.held).filter(Boolean)]){
  const i=owned.indexOf(item)
  if(i<0)return false
  owned.splice(i,1)
 }
 const recruits=r.squad.filter(m=>m.floor)
 if(r.squad.length-recruits.length>2||!unique(recruits.map(m=>m.floor))||!unique(r.squad.filter(m=>!m.floor).map(m=>m.slot)))return false
 if(r.phase==='recruit'&&recruits.some(m=>m.floor===r.n))return false
 if(r.choice!==undefined){
  const i=r.choice
  if(r.phase==='recruit'){if(!offersFor(r).some(m=>m.slot===i))return false}
  else if(r.phase==='supply'){if(!num(i,0,2))return false}
  else if(r.phase==='prize'){if(i!==-1&&(!index(r.squad,i)||!canKeep(r,r.squad[i])))return false}
  else return false
 }
 if(r.comparing!==undefined&&(r.comparing!==true||r.phase!=='recruit'||r.squad.length!==6||r.choice===undefined))return false
 if(r.replace!==undefined&&(!r.comparing||!index(r.squad,r.replace)))return false
 return r.squad.every(m=>{
  const base=originalMember(r,m)
  return base&&m.condition!=null&&typeof m.held==='string'&&
   ['id','level','nature','luminous','xp','bond'].every(k=>m[k]===base[k])&&
   ['iv','skills','moves'].every(k=>m[k].length===base[k].length&&m[k].every((v,i)=>v===base[k][i]))
 })
}
function run(r){
 if(r.format!==undefined)return towerRun(r)
 return r.kind==='tournament'&&flags(r,['invite'])&&num(r.title,1)&&r.limit===4&&num(r.n,0,r.limit-1)&&num(r.recoveries,0,2)
  &&list(r.squad,traits,1,6)&&bag(r.pack)
}
function towerContext(c,b,r){
 const ledger=c.towerEntry,next=b.reward?.next
 if(!ledger||ledger.id!==r.attempt||r.seed!==towerSeed(c,r.attempt)||r.phase!=='ready'||b.mode!=='Battle Tower'||b.practice||b.wild||
  !!next!==!!(b.reward&&b.end==='win')||b.reward&&!flags(b.reward,['atCamp']))return false
 if(next&&(next.format!==2||next.seed!==r.seed||next.charm!==r.charm||next.attempt!==r.attempt||next.n!==r.n+1))return false
 if(ledger.cleared!==(next?.n??r.n)||ledger.closed!==!!(b.reward&&b.end==='loss'||next?.phase==='claimed'))return false
 const q=towerStage(r),team=r.squad.filter(m=>m.condition>0)
 if(!team.length||team.length!==b.playerCount||q.map!==b.id||q.objective!==b.objective||q.level!==b.level)return false
 if(Object.keys(b.bag).length!==Object.keys(r.pack).length||Object.entries(b.bag).some(([k,v])=>!has(r.pack,k)||v>r.pack[k]))return false
 const members=b.units.filter(v=>v.index!=null&&!v.npc)
 if(members.length!==team.length+q.foes.length||!unique(members.map(v=>v.side+':'+v.index)))return false
 return members.every(v=>Number.isInteger(v.index)&&(v.side?q.foes[v.index]===v.id&&v.held!=='Focus Sash'&&!v.sashUsed:
  team[v.index]?.id===v.id&&v.floor===team[v.index].floor&&v.slot===team[v.index].slot&&
  (!v.held||v.held===team[v.index].held)&&(!v.sashUsed||team[v.index].held==='Focus Sash')))
}
function hasReplay(ctx,b){
 const q=ctx.main!=null?storyline[ctx.main]:requests[ctx.side]
 return ctx.replay===true&&q?.tutorial&&q.tutorial===b.tutorial&&!b.practice&&b.id===q.map&&q.place===b.place&&
  b.objective===q.objective&&(ctx.fromForest===undefined||ctx.fromForest===true&&q.key==='forestClinic')
}
function context(ctx,b,c){
 if(ctx?.dialogStep!==undefined&&!num(ctx.dialogStep,0,16))return false
 if(!ctx||!b||!flags(ctx,['edit','intro','read','opening'])||ctx.opening&&(!b.practice||!ctx.rules?.lesson||ctx.kind!=='sandbox'))return false
 if([ctx.kind,ctx.main,ctx.side,ctx.expedition,ctx.league].filter(k=>k!=null).length!==1)return false
 if(ctx.lab!==undefined&&!drillValid(b,ctx))return false
 if(ctx.kind==='tower'&&(!ctx.run||!c.ending))return false
 if(ctx.routeCatch!==undefined){
  const q=contract(c,ctx),v=b.units.find(u=>u.uid===b.mark)
  if(ctx.main==null||ctx.replay||!q||c.place!=='viridian'||!v?.wild||v.id!==ctx.routeCatch||
     b.objective!=='capture'||b.id!==q.map||b.units.filter(u=>u.side).length!==1)return false
  if(b.reward&&b.end==='win'&&(c.skipped.includes(q.n)||!c.caught.includes(v.id)||b.captured.length!==1||b.captured[0]!==v.uid))return false
 }
 if(ctx.replay!==undefined&&(!hasReplay(ctx,b)||!b.tutorial))return false
 if(ctx.kind==null&&!ctx.replay){
  if(!b.reward&&b.captured.length>freeSpaces(c))return false
  if(b.catchLimit!=null&&!num(b.catchLimit,0,6))return false
  if(!b.reward&&lessonCatch(b)&&(b.captured.length>1||b.captured.some(id=>id!==b.mark)))return false
 }
 if(b.berryLure!==undefined)return false
 if(b.pairDrill!==undefined&&!(b.pairDrill===true&&ctx.replay&&b.tutorial==='forest'))return false
 if(ctx.fromForest!==undefined&&!b.pairDrill||b.pairHit!==undefined&&(!b.pairDrill||b.pairHit!==true||b.end!=='win'))return false
 if(ctx.kind==null&&!ctx.replay){
  const q=contract(c,ctx)
  if(!q||b.place!==q.place||b.tutorial!==q.tutorial||b.practice||!num(b.journeyKey,0,4294967295))return false
  if(b.edict!==(q.edict||"mirror")||!b.reward&&b.firstEdict!==q.trial?.previous)return false
  if(b.barrier!==q.barrier||b.rescue?.id!==(q.objective==='rescue'?q.traveler:undefined))return false
  if(!b.reward&&(b.journeyKey!==missionSeed(c,ctx,q)||need(c,q)||b.id!==q.map||b.objective!==q.objective))return false
  if(!b.reward){
   const team=fieldTeam(c,ctx,q)
   const players=b.units.filter(v=>!v.side&&!v.npc&&v.index!=null)
   if(players.some(v=>v.id!==team[v.index]?.id))return false
   if(q.tutorial==='relay'&&(b.playerCount!==team.length||players.length!==team.length||!unique(players.map(v=>v.index))))return false
  }
  if(ctx.league!=null)return num(ctx.league,0,4)&&typeof ctx.rematch==='boolean'&&b.mode==='League'&&
   (!!b.reward||leagueMatch(c,ctx)&&withinLeagueStock(b.bag,c.league.pack))
 }
 if(b.end==='escaped'&&(!ctx.expedition||ctx.kind||ctx.main!=null||ctx.side!=null||!b.wild||b.practice||b.objective!=='defeat'||b.mode!=='Expedition'))return false
 if(b.trailUid!==undefined){
  const target=unit(b,b.trailUid)
  if(!target?.wild||!target.side||target.id!==ctx.expedition?.trail)return false
 }
 if(b.firstEdict!==undefined){
  const mission=ctx.main!=null?storyline[ctx.main]:requests[ctx.side]
  if(b.practice||mission?.edict!==b.edict||!guardianProgress(c,mission.enemy[0]).cleared.some(q=>q.edict===b.firstEdict))return false
 }
 if(b.rescue){
  const request=ctx.main!=null?storyline[ctx.main]:requests[ctx.side]
  if(request?.objective!=='rescue'||request.traveler!==b.rescue.id)return false
 }
 if(ctx.main!=null)return index(storyline,ctx.main)
 if(ctx.side!=null)return index(requests,ctx.side)
 if(ctx.expedition){
  const q=ctx.expedition
  if(!has(landmarks,q.place)||landmarks[q.place].region!==q.region||!q.wild||!Array.isArray(q.enemy)||!q.enemy.every(id=>inHabitat(id,q.region,q.place)))return false
  if(q.trail!==undefined&&!inHabitat(q.trail,q.region,q.place))return false
  if(q.clueTarget!==undefined&&(!dex(q.clueTarget)||!inHabitat(q.clueTarget,q.region,q.place)))return false
  if(q.replaced!==undefined&&(!dex(q.replaced)||!inHabitat(q.replaced,q.region,q.place)||q.enemy.includes(q.replaced)))return false
  if(q.netLoan!==undefined&&(!['safari','reserve','cerulean'].includes(q.place)||q.netLoan!==(q.place==='cerulean'?1:2)||q.emergency))return false
  if(q.duskLoan!==undefined&&(q.place!=='moon'||q.duskLoan!==1||q.emergency||c.discoveries?.includes('lantern')))return false
  if(q.emergency!==undefined&&(q.emergency!==3||q.supplies||!b.reward&&c.bag['Poké Ball']))return false
  if(!flags(q,['locked','charm'])||!validWildRange(q))return false
  if(q.eventSpecies!==undefined&&(!dex(q.eventSpecies)||!q.enemy.includes(q.eventSpecies)))return false
  return region(q.region)&&index(battlefields,q.map)&&list(q.enemy,dex,1,6)&&num(q.level,1,55)&&q.objective==='defeat'&&skies.includes(q.weather)&&text(q.title)&&text(q.details)
 }
 if(!has(modes,ctx.kind))return false
 if(ctx.run){
  const r=ctx.run
  if(ctx.kind!==r.kind||!run(r)||c.league)return false
  if(ctx.kind==='tower')return towerContext(c,b,r)
  if(r.invite&&(c.commitment!=='League'||r.squad.some(m=>m.level!==40)||b.level!==37+r.n*2))return false
  if(b.reward?.next&&!!r.invite!==!!b.reward.next.invite)return false
  const settled=b.end==='win'&&b.reward&&r.n===r.limit-1
  return r.title===c.arenas+(settled?0:1)&&(!b.reward?.next||b.reward.next.title===r.title&&b.reward.next.n===r.n+1)
 }
 const o=ctx.rules
 if(!o||o.kind!==ctx.kind||!['skirmish','sandbox'].includes(o.kind)||!flags(o,['manual','edit','night','wild','lesson'])||!!ctx.edit!==!!o.edit||!list(o.teams,a=>list(a,dex,1,6),2,2)||!plain(o.custom)||!Object.values(o.custom).every(m=>traits(m)))return false
 if(!has(objectives,o.objective)||!skies.includes(o.weather)||!num(o.level,1,55)||!difficulties.includes(o.difficulty))return false
 if(o.edit)return !!validateMap({...o,format:'wild-field',version:1})
 return index(battlefields,o.map)
}
// A confirmed group can predate location ranges. For new hunts the saved
// bounds preserve that group's rolls even if a habitat changes later.
function validWildRange({wildRange:r,level}){
 return r===undefined||list(r,n=>num(n,1,55),2,2)&&r[0]<=r[1]&&Math.floor((r[0]+r[1])/2)===level
}
function validHunt(c,h){
 if(!plain(h)||h.key!==trailSeed(c)||h.region!==c.region||!index(battlefields,h.map)||h.place!==c.place||h.map!==landmarks[c.place]?.map||
   !num(h.level,1,55)||!validWildRange(h)||h.rare!==rareTrail(c)||!list(h.enemy,id=>dex(id)&&inHabitat(id,c.region,c.place),2,3)||!unique(h.enemy))return false
 if(h.revealed===undefined)return h.charm===undefined
 return dex(h.revealed)&&inHabitat(h.revealed,c.region,c.place)&&!h.enemy.slice(0,-1).includes(h.revealed)&&typeof h.charm==='boolean'
}
function cleanTree(o,depth=0){
 if(depth>22)return false
 if(typeof o==='string')return !/[<>\u0000]/.test(o)&&o.length<5000
 if(typeof o==='number')return Number.isFinite(o)
 if(!o||typeof o!=='object')return true
 for(const [k,v] of Object.entries(o)){
  if(['__proto__','constructor','prototype'].includes(k)||/[<>]/.test(k))return false
  if(!cleanTree(v,depth+1))return false
 }
 return true
}
// A suspended field carries its own briefing and an Undo copy of its
// history. Refresh generated instructions for an active mission and use
// its real phases even if its reward has already been granted. Never
// re-scale a completed battle from a later Badge count or reroll a hunt.
function refreshBriefing(c,b,ctx){
 const boss=b.objective==='boss'&&has(bosses,b.edict)
 const defense=ctx.league!=null&&ctx.rematch
 const original=b.label
 const activeStory=!b.reward&&(ctx.main!=null||ctx.side!=null||ctx.league!=null)
 if(activeStory||defense||ctx.routeCatch!=null||boss&&ctx.side!=null){
  const q=contract(c,ctx)
  if(q){
   b.desc=battleBriefing(q,b)
   b.label=q.title
  }
 }
 const lesson=b.tutorial==='duel'||b.tutorial==='relay'
 if(b.label===original&&!lesson&&!boss&&!b.barrier&&!defense&&!missionField(b)&&!['sneak','escort'].includes(b.objective))return
 const refresh=(row,i,rows)=>{
  if((missionField(b)||b.mode==='Legendary')&&row.startsWith('The opposing Trainer sent out '))return opponentIntro(b,row.slice('The opposing Trainer sent out '.length,-1))
  if(boss&&/^Phase [23] · /.test(row))return phaseMessage(b,Number(row[6]),row.endsWith(' — no eligible tiles.')?0:undefined)
  if(b.barrier){
   const {event}=barriers[b.barrier]
   if(!row.startsWith(event)&&/^[^.]+\. (The beacon is exposed!|.+ guards the beacon\.)$/.test(row))
    return event+row.slice(row.indexOf('.')+1)
  }
  if(!b.barrier&&i===rows.length-1&&row.startsWith(original+' · ')){
   // This is the opening line, even after a switch or a rescue. Never
   // replace the original order with what the player should do *now*.
   const atStart=lesson?{tutorial:b.tutorial}:b.rescue?{...b,rescue:{id:b.rescue.id}}:b
   return b.label+' · '+goalTitle(atStart)+'.'
  }
  return row
 }
 b.log=b.log.map(refresh)
 for(const v of b.units)if(v.undo?.[4])v.undo[4]=v.undo[4].map(refresh)
}
// A Kanto save is a complete journey. Earlier campaigns have different
// progress rules, encounters and item ledgers and are never converted.
export function restoreSave(d){
 if(!validSave(d))return null
 restoreLeagueBag(d)
 for(const slot of [d,d.resume]){
  if(slot?.b)restoreStages(slot.b)
  if(slot?.b)refreshBriefing(d.c,slot.b,slot.ctx)
  if(slot?.b&&slot.ctx?.kind==null&&!slot.ctx?.replay)setCatchLimit(d.c,slot.b)
  syncBattleTrail(d.c,slot?.b,slot?.ctx?.expedition)
 }
 return d
}
// Use exactly the same wire format and byte limit for backups and saves.
// Check the serialized state a new tab would read, before touching the slot.
export const maxSaveBytes=32*1024*1024
export function encodeSave(d){
 try{
  const value=JSON.stringify(d)
  if(value.length>maxSaveBytes||value.length>maxSaveBytes/3&&new TextEncoder().encode(value).length>maxSaveBytes)return
  if(validSave(JSON.parse(value)))return value
 }catch{}
}
export function validSave(d){
 return plain(d)&&cleanTree(d)&&validFields(d)
}
function validFields(d){
 try{
  if(d.version!==saveTag.version||d.journey!==saveTag.journey||!plain(d.c)||typeof d.home!=='boolean')return false
  const c=d.c
  if(c.towerEntry!==undefined){
   const e=c.towerEntry
   if(!c.ending||!plain(e)||!num(e.id,1)||!num(e.cleared,0,12)||typeof e.closed!=='boolean'||e.cleared>c.tower)return false
   if(!e.closed&&(d.home||d.ctx?.kind!=='tower'||d.ctx.run?.format!==2))return false
  }
  if(d.towerReset!==undefined||d.resume?.ctx?.kind==='tower')return false
  if(d.towerDraft!==undefined){
   const t=d.towerDraft
   if(!c.ending||c.league||!plain(t)||d.ctx?.kind==='tower'||typeof t.preview!=='boolean'||!list(t.picks,i=>num(i,0,5),t.preview?2:0,2)||!unique(t.picks))return false
  }
  if(!validTrainer(c.trainer)||!firstPartner(c)||!c.caught.includes(c.trainer.first))return false
  if(c.hall!==undefined&&(!plain(c.hall)||!c.ending||!num(c.hall.day,1,c.day)||
   (c.hall.name!==undefined&&c.hall.name!==trainerName(c.hall.name))||
   !list(c.hall.team,m=>plain(m)&&dex(m.id)&&num(m.level,1,maxLevel)&&text(m.nickname,15)&&typeof m.luminous==='boolean'&&deck(m.moves),1,6)))return false
  if(c.evolved!==undefined&&(!list(c.evolved,id=>dex(id)&&species[id].stage>0&&c.caught.includes(id),0,151)||!unique(c.evolved)))return false
  if(c.trail!==undefined&&!trackable(c.trail))return false
  if(c.hunt!==undefined&&!validHunt(c,c.hunt))return false
  if(c.clues!==undefined&&(!plain(c.clues)||!Object.entries(c.clues).every(([id,n])=>String(+id)===id&&trackable(+id)&&num(n,0,trailGoal))))return false
  if(!list(c.box,traits,1,collectionLimit)||!list(c.order,k=>index(c.box,k),1,6)||!unique(c.order)||!bag(c.bag)||!region(c.region))return false
  if(!list(c.seen,dex)||!list(c.caught,dex)||!list(c.badges,region)||!list(c.visits,region)||!list(c.log,v=>text(v)))return false
  if(!list(c.done,k=>index(storyline,k))||!unique(c.done)||!list(c.side,k=>index(requests,k))||!unique(c.side))return false
  if(![c.seen,c.caught,c.badges,c.visits].every(unique)||!journeyValid(c,{has,list,num,unique,plain,traits,bag}))return false
  if(c.box.some(m=>!unique(m.moves)||!m.moves.every(k=>getLearn(m).includes(k))))return false
  if(!num(c.day,1)||!num(c.hour,0,23)||!num(c.seed,0,4294967295)||c.ending&&!has(guilds,c.ending))return false
  if(!['coins','rank','tower','arenas','wins','losses','expeditions'].every(k=>num(c[k])))return false
  if(d.resume&&(d.home||d.resume.ctx?.kind||!field(d.resume.b,c)||!context(d.resume.ctx,d.resume.b,c)))return false
  return d.home?!d.b&&!d.ctx:field(d.b,c)&&context(d.ctx,d.b,c)
 }catch{return false}
}

