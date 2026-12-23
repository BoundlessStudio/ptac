// The Journal, the NPC briefing and deployment resolve the exact same team.
// Use isolated streams so previews cannot spend a campaign roll.
import {completeDex} from '../collection.js'
import {mixSeed,trailSeed,shinyDenominator,rollShiny} from '../wild-odds.js'
import {createMon,wildMon,trainerGear,species,getLearn} from '../roster.js'
import {clamp,rng,choose,moves} from '../rules.js'
import {encounterCapFor,rivalSlots} from './leaders.js'
import {tmFor} from './care.js'
import {prepareMoves,trainOpponent} from './opponents.js'

export const missionSeed=(c,ctx,q)=>ctx.expedition?trailSeed(c):mixSeed(c.seed^(ctx.main!=null?0x3ac415f9:0xf61424e3)^q.n)
// A few trainers demonstrate the new timings with moves their Pokémon
// have actually learned. Preserve signatures, inexpensive attacks, the
// Tower draft and all wild encounter rolls.
// Keep early birds and Fire teams from stacking multiple instant area
// attacks. Overrides affect the opening four only, never species unlocks.
const trainerMoves={18:[1,'Fly'],77:[2,'Flame Wheel'],136:[2,'Mystical Fire'],142:[0,'Ancient Power'],6:[2,'Blast Burn'],9:[3,'Skull Bash'],83:[1,'Sky Attack'],84:[3,'Sky Attack'],130:[2,'Hyper Beam'],137:[2,'Hyper Beam'],143:[2,'Giga Impact']}
// Let Zapdos own Thunder on both visits. The escort controls stats.
const guardianMoves={current:{82:[1,'Metal Sound']},storm:{82:[1,'Metal Sound'],125:[3,'Thunder Wave']}}
function wildLevel(c,q,roll){
 // Scaled habitats and existing scouted saves keep the original capped roll.
 if(!q.wildRange)return clamp(q.level+Math.floor(roll*4)-1,1,encounterCapFor(c))
 const [lo,hi]=q.wildRange
 return lo+Math.floor(roll*(hi-lo+1))
}
export function lineup(c,ctx,q){
 const roaming=!!ctx.expedition
 const opening=roaming?null:q.openingMoves||guardianMoves[q.edict]
 // A battle, its opponents and their colors use separate streams. Reopening
 // the briefing or retrying the same field replays the same encounter.
 const key=missionSeed(c,ctx,q)
 const rand=rng(mixSeed(key^0xb6538073))
 // Keep each rival partner's original nature and IVs when it changes slots.
 const rollTrainer=()=>Math.floor(rand()*9999)
 const slots=rivalSlots(q.rival,c.badges.length),rolls=slots?.map(rollTrainer)
 const palette=rng(mixSeed(key^0x27d4eb2f))
 const charm=q.charm??completeDex(c)
 const bonus=charm?rng(mixSeed(key^0x63e13597)):null
 return q.enemy.map((id,j)=>{
  // Keep every natural roll unchanged. A tracked substitution has its
  // own stable traits and palette, independent of the Pokémon it replaced.
  const identity=mixSeed(key^Math.imul(id,0x632be5ab)^Math.imul(j+1,0x78d4f267))
  const sub=q.replaced&&j===q.enemy.length-1
  const traits=sub?rng(mixSeed(identity^0xb6538073)):rand
  const lv=roaming?wildLevel(c,q,traits()):clamp(q.level+(q.gym&&j===q.enemy.length-1?1:0),1,55)
  const shiny=!!q.wild&&rollShiny(shinyDenominator(id,!!q.rare&&j===0,q.eventSpecies===id),
   sub?rng(mixSeed(identity^0x27d4eb2f)):palette,sub&&charm?rng(mixSeed(identity^0x63e13597)):bonus)
  const m=ctx.main===0?createMon(id,lv,j*31+101,shiny):
   q.wild||q.edict&&j===0?wildMon(id,lv,traits(),shiny,roaming?mixSeed(identity^0xd83a7fa9)/4294967296:null):createMon(id,lv,slots?rolls[slots[j]]:rollTrainer())
  if(q.tutorial==='duel')m.moves=['Tackle']
  if(q.gym){
   m.held=choose(['Muscle Band',species[id].evolutions.length?'Eviolite':'Wise Glasses','Choice Scarf','Leftovers'],j)
   m.skills=lv>=12?[0,3,4]:[0]
  }
  const preset=opening?.[id]||(!q.wild&&!roaming&&!q.edict&&trainerMoves[id])
  if(preset){
   const [slot,name]=preset
   if(getLearn(m).includes(name)&&!m.moves.includes(name)){
    // A signature or finisher can't strand the Pokémon at one EP.
    const cheap=k=>moves[k].c===1&&moves[k].p>0&&k!=='False Swipe'
    const i=[slot,3,2,1,0].find(i=>i<=m.moves.length&&(cheap(name)||m.moves.some((k,l)=>l!==i&&cheap(k))))
    if(i!=null)m.moves[i]=name
   }
  }
  prepareMoves(m,q,c.badges.length)
  trainOpponent(m,q,q.gym&&j===q.enemy.length-1&&q.signature&&tmFor(id,q.signature),c.badges.length)
  if(q.gym)m.held=trainerGear(m,m.held)
  if(m.held==='Choice Scarf'&&m.moves.some(k=>!moves[k].p))m.held='Leftovers'
  return m
 })
}

// Show the actual group, which may cover only part of the habitat range.
export function opponentLevels(group){
 const levels=group.map(v=>v.level)
 const low=Math.min(...levels),high=Math.max(...levels)
 return low===high?String(low):low+'–'+high
}

// A Gym's trainer, Leader and mentor each have their own level and roster.
// Only name an incoming tactic if someone in this particular fight has it.
export function gymBriefing(c,ctx,q){
 const id=q.coach??q.gymId??q.mentor
 if(id!==2&&id!==4&&id!==5)return
 const team=lineup(c,ctx,q)
 const has=name=>team.find(m=>m.moves.includes(name))
 let text
 if(id===2){
  const user=has('Low Sweep')
  if(user)text=(q.coach!=null?'Electric hits won’t hurt a Ground type. ':'Watch the turn order, recruit! ')+species[user.id].name+' can still slow a neighbor with Low Sweep. Keep a tile between you.'
 }else if(q.coach===4){
  if(has('Sludge Bomb'))text='Keep an eye on the ground. Sludge Bomb leaves a poison cloud. Look for a clear path before you move.'
 }else if(q.gymId===4&&has('Clear Smog')){
  text='Building up your strength? Weezing knows Clear Smog. One hit wipes out your partner’s boosts. It’ll undo any stat drops I gave that partner, too.'
 }else if(id===5){
  const push=has('Psychic'),warp=has('Teleport')
  if(push)text=species[push.id].name+' can push a partner with Psychic. Look one tile behind you before choosing where to stand.'
  else if(warp)text=species[warp.id].name+' can use Teleport to reach an empty square behind you. Which partner could cover that opening?'
 }
 if(text){
  q.talk=q.talk.map(([who,line])=>[who,who===q.speaker&&line===q.details?text:line])
  q.details=text
 }
}
