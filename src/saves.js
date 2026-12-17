// Accept only game state from an imported backup. Optional values are checked
// before rendering a prompt, so a malformed file cannot overwrite a healthy slot.
import {updateMoveNames} from './move-names.js'
import {isStat,changes} from './battle-stats.js'
import {validAssist} from './assists.js'
import {barriers} from './barriers.js'
import {isBerry} from './berries.js'
import {validTrainer,trainerName} from './trainer.js'
import {species,passives,derive,getLearn,v12Moves} from './roster.js'
import {catalog} from './catalog.js'
import {types,schools,choose,skies,oldSignatures,moves,balls,statusText,items,gear,natures,terrainRules} from './rules.js'
import {battlefields,regions} from './boards.js'
import {storyline,requests,guilds,choices,bosses} from './story.js'
import {objectives,active,unit,alive,replacements} from './combat.js'
import {legacyForm} from './forms.js'
import {formStats} from './transform.js'
import {trackable,inHabitat,trailGoal,syncBattleTrail} from './trails.js'
import {revealExpedition} from './campaign.js'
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
const met=info=>!info||plain(info)&&num(info.day,1)&&index(battlefields,info.map)&&num(info.level,1,55)&&(info.ball===''||balls.includes(info.ball))&&flags(info,['guardian'])&&
 (info.tower===undefined||num(info.tower,1,12)&&towerFloors[info.tower-1].map===info.map&&!info.ball&&!info.guardian)
const traits=(m,tower=false,field=false)=>plain(m)&&dex(m.id)&&(field||m.transformed===undefined&&m.original===undefined&&m.copy===undefined)&&flags(m,['luminous','favorite'])&&met(m.met)&&(m.caughtIn===undefined||balls.includes(m.caughtIn))&&(m.form==null||num(m.form)&&!m.luminous&&legacyForm(m.id,m.form))&&num(m.level,1,55)&&(m.role==null||has(oldSignatures,m.role))&&natures.includes(m.nature)
 &&(m.mastery==null||m.role!=null&&plain(m.mastery)&&Object.entries(m.mastery).every(([k,v])=>has(oldSignatures,k)&&num(v,1,3)))
 &&(m.inherit==null||has(oldSignatures,m.inherit)&&m.mastery?.[m.inherit]===3)
 &&list(m.iv,n=>num(n,0,3),3,6)&&m.iv.length===(m.role?3:6)&&list(m.skills,i=>num(i,0,7),0,4)&&(m.role||m.skills.every((k,i)=>(k>>1)===i))&&deck(m.moves)
 &&(!m.held||has(gear,m.held)||tower&&m.held==='Focus Sash')&&num(m.bond,0,100)&&num(m.xp)&&(m.nickname==null||text(m.nickname,15))
 &&(m.condition==null||Number.isFinite(m.condition)&&m.condition>=0&&m.condition<=1)&&(m.legacy==null||list(m.legacy,k=>has(moves,k),0,220))
// Accept the retired condition only on input, with the original duration limits.
// Before the stat update a Speed boost and slowdown could coexist.
const statuses=d=>plain(d)&&Object.entries(d).every(([k,n])=>
 (has(statusText,k)||k==='silence')&&num(n,1,k==='alert'||k==='recharge'?1:99)&&
 (!isStat(k)||changes[k].stat==='speed'||!Object.hasOwn(d,changes[k].opposite)))
function validTransformation(u){
 const old=u.original
 if(u.transformed===undefined){
  if(u.mode!==species[u.id].mode)return false
  if(!old)return u.copy===undefined||u.copy===0
  return num(u.copy,1,3)&&deck(old.moves)&&list(old.types,t=>types.includes(t),1,2)
 }
 if(!dex(u.transformed)||u.transformed===132||!plain(old)||!u.hp||u.reserve||u.left||u.copy!==undefined||u.role)return false
 const matches=(v,s)=>v.mode===s.mode&&v.passive===s.passive&&Array.isArray(v.types)&&v.types.length===s.types.length&&v.types.every((t,i)=>t===s.types[i])
 return matches(u,species[u.transformed])&&matches(old,species[u.id])&&deck(old.moves)&&old.moves.includes('Transform')&&
  unique(old.moves)&&formStats.every(k=>num(old[k]))&&num(old.speed,1)&&num(old.steps,0,30)&&num(old.jump,0,15)&&
  Object.keys(old).every(k=>formStats.includes(k)||['types','moves','passive','mode'].includes(k))
}
function fighter(u,tower){
 return traits(u,tower,true)&&text(u.name,40)&&u.name.length>0&&validTransformation(u)&&num(u.turns)&&flags(u,['npc','boss','wisp','wild','wide','escort','moved','spotted','reserve','deployed','replaced'])&&num(u.uid,1)&&slot(u.i)&&num(u.side,0,1)&&num(u.dir,0,3)&&num(u.hp,0,u.max)&&num(u.max,1)
  &&num(u.cap,1)&&num(u.energy,0,u.cap)&&num(u.attack)&&(u.role?num(u.armor):num(u.defense)&&num(u.spAttack)&&num(u.spDefense))&&num(u.speed,1)&&num(u.at)&&num(u.steps,0,30)&&num(u.jump,0,15)
  &&statuses(u.status)&&has(passives,u.passive)&&list(u.types,k=>types.includes(k),1,2)
  &&(u.berryUsed==null||isBerry(u.berryUsed)&&u.held==='')
  &&(!u.undo||Array.isArray(u.undo)&&slot(u.undo[0])&&num(u.undo[1],0,3)&&num(u.undo[2],1,u.max)&&statuses(u.undo[3])&&(!u.undo[4]||list(u.undo[4],v=>text(v)))&&(u.undo[5]==null||isBerry(u.undo[5])&&u.berryUsed===u.undo[5]))
}
function tile(t){
 return t&&slot(t.i)&&num(t.x,0,10)&&num(t.z,0,7)&&t.i===t.z*11+t.x&&num(t.h,0,6)&&has(terrainRules,t.kind)
  &&['','tree','rock','wall','vines'].includes(t.prop)&&(t.wallType===undefined||t.prop==='wall'&&['Ice','Steel'].includes(t.wallType))&&(!t.dry||has(terrainRules,t.dry))&&(!t.thaw||has(terrainRules,t.thaw))
}
function field(b,c,ctx){
 if(!b||b.w!==11||b.h!==8||!index(battlefields,b.id)||!region(b.region)||!has(objectives,b.objective)||!skies.includes(b.weather)||!difficulties.includes(b.difficulty))return false
 // The battle label is display text. Only the current Tower can issue a Sash.
 const tower=ctx?.kind==='tower'&&ctx.run?.format===2
 if(!list(b.units,u=>fighter(u,tower&&!u.side&&!u.npc&&!u.wisp&&u.index!=null),2,180)||!active(b)||!unit(b,b.mark)||!unique(b.units.map(v=>v.uid))||!b.end&&!b.replacement&&!active(b).hp)return false
 if(b.units.some(u=>u.transformed&&!b.units.some(v=>v!==u&&!v.wisp&&v.id===u.transformed)))return false
 if(b.fieldLimit!==undefined&&![0,2,3].includes(b.fieldLimit))return false
 if(!b.end&&!b.replacement&&active(b).reserve)return false
 // A recovery turn is resolved by the clock. It can't be a player's
 // pending choice, stored in a Poké Ball or restored by Undo.
 if(b.units.some(v=>v.undo?.[3]?.recharge||v.status.recharge&&
   (!v.hp||v.reserve||!b.end&&!b.replacement&&v.uid===b.cur)))return false
 if(b.units.some(u=>u.reserve&&(!b.fieldLimit||u.npc||u.boss||u.wisp||u.escort||!u.hp||u.index==null||!u.wild&&!num(u.restAt,0,b.time))))return false
 if(b.fieldLimit&&[0,1].some(side=>alive(b).filter(v=>v.side===side&&!v.npc&&!v.wisp&&v.index!=null).length>(side&&(b.wild||b.objective==='boss')?3:b.fieldLimit)))return false
 if(!num(b.cur,1,b.serial)||!num(b.mark,1,b.serial)||!num(b.playerCount,1,6)||b.units.some(u=>u.uid>b.serial))return false
 if(!flags(b,['practice','manual','wild','night'])||b.lightning!=null&&!slot(b.lightning))return false
 if(b.lesson!=null&&(!b.practice||!num(b.lesson,0,riverSteps.length)||b.lesson<riverSteps.length&&riverSteps[b.lesson][0]!==active(b).id))return false
 if(!list(b.tiles,tile,88,88)||b.tiles.some((t,i)=>t.i!==i)||!list(b.captured,k=>!!unit(b,k))||!bag(b.bag))return false
 if(b.wave!=null&&(!plain(b.wave)||!dex(b.wave.id)||!slot(b.wave.i)||!num(b.wave.level,1,55)||b.wave.round!==b.round+1||!['guard','survive','block','control'].includes(b.objective)
  ||b.wave.round>(b.objective==='control'?3:5)
  ||!b.units.some(u=>u.side&&!u.npc&&u.index!=null&&u.id===b.wave.id&&u.level===b.wave.level)))return false
 if(b.units.some(v=>!validAssist(b,v)))return false
 if(!list(b.casts,c=>c&&unit(b,c.uid)&&!unit(b,c.uid).reserve&&slot(c.i)&&has(moves,c.name)&&num(c.at))||!list(b.log,t=>text(t),0,160))return false
 if(b.catchEdition!==undefined&&b.catchEdition!==1)return false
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
  if(r.growth!==undefined&&!list(r.growth,g=>plain(g)&&index(c.box,g.index)&&num(g.from,1,55)&&num(g.xp)&&num(g.choices,0,4)&&list(g.moves,k=>has(moves,k),0,50),0,6))return false
  if(r.arrivals!==undefined&&!list(r.arrivals,g=>plain(g)&&index(c.box,g.index)&&typeof g.first==='boolean',0,180))return false
  if(!unique([...(r.growth||[]),...(r.arrivals||[])].map(g=>g.index)))return false
  if(r.xp!=null&&!num(r.xp)||r.coins!=null&&!num(r.coins))return false
 }
 return true
}
function towerRun(r){
 if(r.kind!=='tower'||r.format!==2||r.limit!==12||!num(r.n,0,12)||!num(r.seed,0,4294967295)||!num(r.attempt,1)||
  typeof r.charm!=='boolean'||!list(r.squad,m=>traits(m,true),2,6)||!bag(r.pack)||!list(r.locker,k=>text(k,30),0,3))return false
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
 return ['tournament','tower'].includes(r.kind)&&r.limit===(r.kind==='tower'?12:4)&&num(r.n,0,r.limit-1)&&num(r.recoveries,0,2)
  &&list(r.squad,traits,1,6)&&bag(r.pack)
}
function towerContext(c,b,r){
 const ledger=c.towerEntry,next=b.reward?.next
 if(r.format===undefined)return !ledger&&r.phase===undefined&&next?.format===undefined
 if(!ledger||ledger.id!==r.attempt||r.seed!==towerSeed(c,r.attempt)||r.phase!=='ready'||b.mode!=='Battle Tower'||b.practice||b.wild||
  !!next!==!!(b.reward&&b.end==='win')||b.reward&&!flags(b.reward,['atCamp']))return false
 if(next&&(next.format!==2||next.seed!==r.seed||next.charm!==r.charm||next.attempt!==r.attempt||next.n!==r.n+1))return false
 if(ledger.cleared!==(next?.n??r.n)||ledger.closed!==!!(b.reward&&b.end==='loss'||next?.phase==='claimed'))return false
 const q=towerStage(r),team=r.squad.filter(m=>m.condition>0)
 if(!team.length||team.length!==b.playerCount||q.map!==b.id||q.objective!==b.objective||q.level!==b.level)return false
 if(Object.keys(b.bag).length!==Object.keys(r.pack).length||Object.entries(b.bag).some(([k,v])=>!has(r.pack,k)||v>r.pack[k]))return false
 const members=b.units.filter(v=>v.index!=null&&!v.wisp&&!v.npc)
 if(members.length!==team.length+q.foes.length||!unique(members.map(v=>v.side+':'+v.index)))return false
 return members.every(v=>Number.isInteger(v.index)&&(v.side?q.foes[v.index]===v.id:
  team[v.index]?.id===v.id&&v.floor===team[v.index].floor&&v.slot===team[v.index].slot&&(!v.held||v.held===team[v.index].held)))
}
function context(ctx,b,c){
 if(!ctx||!b||!flags(ctx,['edit','intro','read','opening'])||ctx.opening&&(!b.practice||!ctx.rules?.lesson||ctx.kind!=='sandbox'))return false
 if(ctx.kind==='tower'&&(ctx.main!=null||ctx.side!=null||ctx.expedition||!ctx.run))return false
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
  if(q.trail!==undefined&&!inHabitat(q.trail,q.region))return false
  if(q.clueTarget!==undefined&&(!dex(q.clueTarget)||!inHabitat(q.clueTarget,q.region)))return false
  if(q.replaced!==undefined&&(!dex(q.replaced)||!inHabitat(q.replaced,q.region)||q.enemy.includes(q.replaced)))return false
  if(!flags(q,['locked','charm']))return false
  if(q.eventSpecies!==undefined&&(!dex(q.eventSpecies)||!q.enemy.includes(q.eventSpecies)))return false
  return region(q.region)&&index(battlefields,q.map)&&list(q.enemy,dex,1,6)&&num(q.level,1,55)&&q.objective==='defeat'&&skies.includes(q.weather)&&text(q.title)&&text(q.details)
 }
 if(!has(modes,ctx.kind))return false
 if(ctx.run)return ctx.kind===ctx.run.kind&&run(ctx.run)&&(ctx.kind!=='tower'||towerContext(c,b,ctx.run))
 const o=ctx.rules
 if(!o||o.kind!==ctx.kind||!['skirmish','gym','sandbox'].includes(o.kind)||!flags(o,['manual','edit','night','wild','lesson'])||!!ctx.edit!==!!o.edit||!list(o.teams,a=>list(a,dex,1,6),2,2)||!plain(o.custom)||!Object.values(o.custom).every(m=>traits(m)))return false
 if(!has(objectives,o.objective)||!skies.includes(o.weather)||!num(o.level,1,55)||!difficulties.includes(o.difficulty))return false
 if(o.edit)return !!validateMap({...o,format:'wild-field',version:1})
 return index(battlefields,o.map)
}
function validHunt(c,h){
 if(!plain(h)||h.key!==trailSeed(c)||h.region!==c.region||!index(battlefields,h.map)||Math.floor(h.map/5)!==c.region||
   !num(h.level,1,55)||h.rare!==rareTrail(c)||!list(h.enemy,id=>dex(id)&&inHabitat(id,c.region),2,3)||!unique(h.enemy))return false
 if(h.revealed===undefined)return h.charm===undefined
 return dex(h.revealed)&&inHabitat(h.revealed,c.region)&&!h.enemy.slice(0,-1).includes(h.revealed)&&typeof h.charm==='boolean'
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
// Reconstruct exactly which options a pre-stat save could already relearn.
// Keep this list independent of the current energy prices.
const earlyMoves=['Tackle','Fire Fang','Bubble','Thunder Shock','Razor Leaf','Rime','Palm strike','Sting','Mudball','Feather','Pulse','Nip','Flint','Wisp','Claw','Swipe','Metal Claw','Dewdrop']
export function previousMoves(m){
 const {id}=m,[first,second=first]=species[id].types
 const s=schools[first],t=schools[second],cheap=earlyMoves[types.indexOf(first)]
 const dusk=[24,52,53,94,97,150].includes(id)?['Midnight','Eclipse']:[]
 const learn=[...new Set([...catalog[id][9].split('/'),cheap,choose(t,id+4),...dusk,...s,...t,'Tackle','Feint','Vault'])]
 if(learn.slice(0,4).every(k=>!earlyMoves.includes(k)))learn.splice(3,0,learn.splice(learn.indexOf(cheap),1)[0])
 return learn.slice(0,5+Math.floor(m.level/2))
}
// Only called on validated, freshly decoded data. A custom battle keeps copies
// of a partner in the lineup, field and sometimes a suspended run.
export function restoreSave(d){
 if(!plain(d)||!cleanTree(d))return null
 updateMoveNames(d)
 if(!validFields(d))return null
 // A suspended battle and its pre-movement snapshot can both outlive an update.
 for(const b of [d.b,d.resume?.b]){
  if(!b)continue
  for(const u of b.units){
   delete u.status.silence
   delete u.undo?.[3]?.silence
  }
 }
 if(d.c.moveEdition===undefined){
  // Existing players keep every previously unlocked option, including
  // former level-up moves they are not using. Active battles and the
  // Hall of Fame retain their recorded moves. Ditto is upgraded below.
  for(const m of d.c.box){
   if(m.role)continue
   const knows=getLearn(m)
   const keep=[...v12Moves(m),...m.moves].filter(k=>!knows.includes(k))
   if(keep.length)m.legacy=[...new Set([...(m.legacy||[]),...keep])]
  }
  d.c.moveEdition=1
 }
 function migrate(node){
  if(!node||typeof node!=='object')return
  if(Object.hasOwn(node,'wide')&&dex(node.id))delete node.wide
  if(Object.hasOwn(node,'form')&&dex(node.id))delete node.form
  if(dex(node.id)&&has(oldSignatures,node.role)&&Array.isArray(node.iv)&&node.iv.length===3&&Array.isArray(node.moves)){
   // Preserve equipped moves, every unlocked move and former signatures as
   // relearnable options. Return old role talent points for stat training.
   const earned=Object.keys(node.mastery||{}).filter(k=>node.mastery[k]===3)
   node.legacy=[...new Set([...(node.legacy||[]),...previousMoves(node),...node.moves,...[node.role,...earned].map(k=>oldSignatures[k]).filter(Boolean)])]
   node.iv.push(0,0,0);node.skills=[]
   delete node.role;delete node.mastery;delete node.inherit
   if(node.uid){
    const d=derive(node)
    node.attack=d.attack;node.defense=d.defense;node.spAttack=d.spAttack;node.spDefense=d.spDefense
    delete node.armor;node.deployed=true
   }
  }
  for(const v of Object.values(node))migrate(v)
 }
 migrate(d)
 // Old Ditto had a configurable four-move set. Do not erase a borrowed
 // set or rewrite a Hall of Fame record. A pre-update copy has no model ID,
 // so let it finish its original countdown, then give the player Transform.
 function updateDitto(m){
  if(m?.id!==132)return
  delete m.legacy
  const base=m.original||m
  base.moves=['Transform']
  if(m.uid)base.passive=species[132].passive
  if(m.copy)m.passive=species[132].passive
 }
 d.c.box.forEach(updateDitto)
 for(const slot of [d,d.resume]){
  if(!slot?.b||slot.ctx.kind==='sandbox')continue
  slot.b.units.forEach(updateDitto)
  if(['skirmish','gym'].includes(slot.ctx.kind)&&slot.ctx.rules)Object.values(slot.ctx.rules.custom).forEach(updateDitto)
  if(Array.isArray(slot.ctx.run?.squad))slot.ctx.run.squad.forEach(updateDitto)
  if(Array.isArray(slot.b.reward?.next?.squad))slot.b.reward.next.squad.forEach(updateDitto)
 }
 // The fixed-team Tower has been retired. Preserve an underlying story
 // or hunt verbatim, including any pending catches. Never re-award money.
 if(d.ctx?.kind==='tower'&&d.ctx.run?.format===undefined){
  const unfinished=!d.b.end||d.b.end==='win'&&d.ctx.run.n+1<d.ctx.run.limit
  d.home=!d.resume;d.ctx=d.resume?.ctx||null;d.b=d.resume?.b||null;d.resume=null
  if(unfinished)d.towerReset=true
 }
 for(const slot of [d,d.resume])syncBattleTrail(d.c,slot?.b,slot?.ctx?.expedition)
 return d
}
// Inspecting a backup shouldn't create an expedition. Only claim the
// existing field when the player actually continues an old campaign.
export function resumeHunt(d){
 for(const slot of [d,d.resume]){
  const b=slot?.b,q=slot?.ctx?.expedition
  if(!q||!b||b.reward&&b.end!=='loss')continue
  if(!d.c.hunt&&q.region===d.c.region&&q.rare===rareTrail(d.c)&&q.enemy.length>=2&&q.enemy.length<=3){
   revealExpedition(d.c,q)
   if(!validHunt(d.c,d.c.hunt))delete d.c.hunt
  }
 }
}
export function validSave(d){
 return plain(d)&&cleanTree(d)&&validFields(d)
}
function validFields(d){
 try{
  if(d.version!==2||!plain(d.c)||typeof d.home!=='boolean')return false
  const c=d.c
  if(c.towerEntry!==undefined){
   const e=c.towerEntry
   if(!plain(e)||!num(e.id,1)||!num(e.cleared,0,12)||typeof e.closed!=='boolean'||e.cleared>c.tower)return false
   if(!e.closed&&(d.home||d.ctx?.kind!=='tower'||d.ctx.run?.format!==2))return false
  }
  if(!flags(d,['towerReset'])||d.resume?.ctx?.kind==='tower'||d.towerReset&&(d.towerDraft||d.ctx?.kind==='tower'))return false
  if(d.towerDraft!==undefined){
   const t=d.towerDraft
   if(!plain(t)||d.ctx?.kind==='tower'||typeof t.preview!=='boolean'||!list(t.picks,i=>num(i,0,5),t.preview?2:0,2)||!unique(t.picks))return false
  }
  if(c.moveEdition!==undefined&&c.moveEdition!==1)return false
  if(!validTrainer(c.trainer))return false
  if(c.hall!==undefined&&(!plain(c.hall)||!c.ending||c.done?.length!==storyline.length||!num(c.hall.day,1,c.day)||
   (c.hall.name!==undefined&&c.hall.name!==trainerName(c.hall.name))||
   !list(c.hall.team,m=>plain(m)&&dex(m.id)&&num(m.level,1,55)&&text(m.nickname,15)&&typeof m.luminous==='boolean'&&deck(m.moves),1,6)))return false
  if(c.trail!==undefined&&!trackable(c.trail))return false
  if(c.hunt!==undefined&&!validHunt(c,c.hunt))return false
  if(c.clues!==undefined&&(!plain(c.clues)||!Object.entries(c.clues).every(([id,n])=>String(+id)===id&&trackable(+id)&&num(n,0,trailGoal))))return false
  if(!list(c.box,traits,1)||!list(c.order,k=>index(c.box,k),1,6)||!unique(c.order)||!bag(c.bag)||!region(c.region))return false
  if(!list(c.seen,dex)||!list(c.caught,dex)||!list(c.badges,region)||!list(c.visits,region)||!list(c.log,v=>text(v)))return false
  if(!list(c.done,k=>index(storyline,k))||c.done.some((n,i)=>n!==i)||!list(c.side,k=>index(requests,k))||!unique(c.side))return false
  if(!plain(c.bond)||!Object.keys(guilds).every(k=>num(c.bond[k]))||!plain(c.flags)||!Object.entries(c.flags).every(([n,k])=>has(choices,n)&&has(guilds,k)))return false
  if(!num(c.day,1)||!num(c.hour,0,23)||!num(c.seed,0,4294967295)||c.ending&&!has(guilds,c.ending))return false
  if(c.done.length===storyline.length&&!c.ending)return false
  if(!['coins','rank','tower','arenas','wins','losses','expeditions'].every(k=>num(c[k])))return false
  if(d.resume&&(!field(d.resume.b,c,d.resume.ctx)||!context(d.resume.ctx,d.resume.b,c)))return false
  return d.home?!d.b:field(d.b,c,d.ctx)&&context(d.ctx,d.b,c)
 }catch{return false}
}

