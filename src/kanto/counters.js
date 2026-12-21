import {compareTypes,battleHint,typeOptions} from '../matchups.js'
import {species,getLearn,derive} from '../roster.js'
import {moves,struggle} from '../rules.js'
import {effectiveness} from '../combat.js'
import {availablePool} from './populations.js'
import {landmarks} from './atlas.js'
import {trailTo} from './travel.js'
import {catalogByKey,storyline} from '../story.js'
import {freeSpaces} from '../capacity.js'

// Opponents in the brief are visible. Their shiny roll and random traits
// stay hidden until battle. Look only at the moves they actually bring.
export const opponents=b=>b.units.filter(v=>v.side&&v.index!=null).map(v=>v.original?{...v,...v.original}:v)
export function counterOption(c,b){
 const foes=opponents(b),{best}=battleHint(c,foes,b.fieldLimit)
 return partyCounter(c,b,foes,best)
}

// Partners available even on a zero-Badge journey. A trail is a search,
// never a promise about the Pokémon in the next expedition.
const water=[54,'cerulean','Water Gun'],electric=[100,'r5','Thunderbolt'],fire=[37,'celadon','Ember']
const routes=[
 water,electric,[50,'diglett','Mud Shot'],fire,
 [96,'saffron','Psybeam'],[52,'r5','Bite'],water,[60,'cerulean','Bubble']
]
// A weather or immunity lesson can still suggest a catch when the
// current leads already have a safe attack against every opponent.
export function gymTrail(c,leader){
 if(!routes[leader]||!freeSpaces(c))return
 const [id,place]=routes[leader]
 if(c.box.some(m=>m.id===id)||!availablePool(c,landmarks[place]).includes(id)||trailTo(c,place).blocked)return
 return {id,name:species[id].name,place}
}
// A late visit to Route 22 can face evolved leads or extra partners.
// Test a potential catch against the actual front line before suggesting it.
const rock=[95,'pewter','Rock Throw'],spearow=[21,'r1','Peck'],smash=[95,'pewter','Rock Smash']
const rivalRoutes={4:rock,5:water,6:rock,7:electric,8:electric,9:electric,1:spearow,2:spearow,3:spearow,133:smash,135:electric}
// On Victory Road the rival keeps the evolved starter in reserve. The
// first three opponents alone can give a very misleading recommendation.
function summitCounter(c,b,foes){
 const team=c.order.map(i=>c.box[i])
 const threats=[]
 for(const foe of foes.filter(v=>v.index>=b.fieldLimit)){
  const against=m=>compareTypes(m,foe)
  const answer=m=>{
   if(m.condition===0||m.level<foe.level-6)return
   const {out,back}=against(m)
   if(out?.mult>1&&!(back?.mult>1))return out.move.name
  }
  if(team.some(answer))continue
  const exposed=team.filter(m=>against(m).back?.mult>1).length
  if(exposed<2||exposed*2<team.length)continue
  threats.push({foe,exposed,answer})
 }
 threats.sort((a,b)=>b.exposed-a.exposed||b.foe.index-a.foe.index)
 // Look for a safe answer anywhere in the PC before suggesting travel.
 for(const {foe,exposed,answer} of threats){
  const index=c.box.findIndex((m,i)=>!c.order.includes(i)&&answer(m))
  if(index>=0){
   const m=c.box[index]
   return {m,index,move:answer(m),foe,exposed}
  }
 }
 for(const {foe,exposed,answer} of threats){
  // Jolteon carries Trailblaze. A Poison type can use a Ground move
  // without taking extra damage from its Grass attack.
  const routes=foe.id===135?[[88,'r14','Mud Shot'],[50,'diglett','Mud Shot']]:[electric,water,fire]
  for(const [id,place,move] of routes){
   if(team.some(m=>m.id===id)||!getLearn({id,level:5}).includes(move))continue
   if(!answer({id,level:foe.level,moves:[move]}))continue
   const p=landmarks[place]
   if(availablePool(c,p).includes(id)&&!trailTo(c,place).blocked)return {id,place,where:p.name,move,foe,exposed,name:species[id].name}
  }
 }
}
// For a League retry or an outnumbered story party, check who can help
// in the next match. Rate answers to the opposing reserves as well as
// the leads, preferring a ready partner in storage before a new catch.
function squadCounter(c,foes){
 if(!foes.length||c.league)return
 const team=c.order.map(i=>c.box[i]),level=Math.max(...foes.map(v=>v.level))-6
 const safe=pair=>pair.out?.mult>1&&!(pair.back?.mult>1)
 const gaps=foes.map(foe=>{
  const pairs=team.filter(m=>m.condition!==0&&m.level>=level).map(m=>compareTypes(m,foe))
  const risk=pairs.filter(p=>p.back?.mult>1).length
  const answers=pairs.filter(safe).length
  return {foe,weight:answers>1?0:1+risk+(answers?0:3)}
 }).filter(g=>g.weight)
 if(!gaps.length)return
 const rates=new Map()
 const rate=m=>{
  // Compare at the level available on entry. A wild Pokémon has no
  // guaranteed Nature, training, IVs or held item. Use neutral values.
  const stats=derive(m.iv?m:{...m,level,skills:[],iv:[0,0,0,0,0,0]})
  const key=[m.id,m.level,stats.attack,stats.spAttack,...m.moves].join('|')
  if(rates.has(key))return rates.get(key)
  let score=0
  const hits=[]
  for(const {foe,weight} of gaps){
   const pair=compareTypes(m,foe)
   if(safe(pair)){
    // Identical type charts can hide a weak attack. Use the same power
    // and offense terms as combat without promising damage for an unknown
    // tile. Keep the adjustment bounded so coverage still matters most.
    const move=pair.out.move
    const offense=move.category==='Special'?stats.spAttack:stats.attack
    const strength=move.p*(1+(m.level??level)*.021)+offense*.46
    const points=weight*(pair.out.mult+(pair.out.same?1:0))*Math.min(1.1,.5+strength/180)
    hits.push({foe,move:pair.out.move.name,points})
    score+=points
   }else if(pair.back?.mult>1)score-=weight
  }
  const result={score,hits:hits.sort((a,b)=>b.points-a.points)}
  rates.set(key,result)
  return result
 }
 const candidates=[]
 for(const [index,m] of c.box.entries()){
  if(m.condition===0||m.level<level||c.order.includes(index))continue
  const {score,hits}=rate(m)
  if(score>0)candidates.push({index,m,score,hits})
 }
 // Check the public learnset rather than assuming a particular wild roll.
 // Offer only Pokémon present in a habitat the trainer can reach now.
 if(!candidates.length&&freeSpaces(c)){
  const seen=new Set(team.map(m=>m.id))
  for(const p of Object.values(landmarks)){
   if(!p.habitat||trailTo(c,p.id).blocked)continue
   for(const id of availablePool(c,p)){
    if(seen.has(id))continue
    seen.add(id)
    const {score,hits}=rate({id,moves:getLearn({id,level})})
    if(score>0)candidates.push({id,name:species[id].name,where:p.name,place:p.id,score,hits})
   }
  }
 }
 const pick=candidates.sort((a,b)=>b.score-a.score||b.hits.length-a.hits.length)[0]
 if(pick)return {...pick,move:pick.hits[0].move}
}
// In Viridian a different one-on-one answer to each lead can look safe
// while leaving every partner exposed to another lead in the sand. An
// immediate attack from range avoids waiting through a charge and chip damage.
function sandCounter(c,front){
 const level=Math.max(...front.map(v=>v.level))-6
 const exposed=m=>front.some(v=>typeOptions(v,m)[0]?.mult>1)
 const good=({move,mult})=>mult>1&&!move.delay&&!move.recharge&&move.r>=2
 const ready=m=>m.condition!==0&&m.level>=level&&!exposed(m)
 const team=c.order.map(i=>c.box[i])
 if(team.filter(exposed).length*2<team.length||
   team.some(m=>ready(m)&&front.every(v=>typeOptions(m,v).some(good))))return
 const answer=m=>typeOptions(m,front[0]).find(hit=>good(hit)&&front.every(v=>effectiveness(hit.move,v)>1))?.move.name
 const solar=team.some(m=>m.moves.includes('Solar Beam'))
 for(const [index,m] of c.box.entries()){
  if(c.order.includes(index)||!ready(m))continue
  const move=answer(m)
  if(move)return {m,index,move,sand:true,solar}
 }
 if(!freeSpaces(c))return
 const place='cerulean',p=landmarks[place]
 if(trailTo(c,place).blocked)return
 const residents=availablePool(c,p)
 for(const id of [62,61,120,60]){
  if(!residents.includes(id)||team.some(m=>m.id===id))continue
  const m={id,level,moves:getLearn({id,level})}
  if(!ready(m))continue
  const move=answer(m)
  if(move)return {id,place,where:p.name,move,name:species[id].name,sand:true,solar}
 }
}
// The trainer and Leader teach the same lesson. Keep the combat flag
// exclusive to Leaders. Recognize trainers from the existing story record
// so a previously suspended training fight gets the same debrief.
export function gymCourt(b){
 const id=b.id-40
 if(b.gym)return id
 const q=catalogByKey['coach'+id]
 if(q&&b.mode==='Story'&&b.place===q.place&&b.label===q.title&&b.objective===q.objective)return q.coach
}
export function partyCounter(c,b,foes,best){
 if(b.mode==='League'&&b.place==='indigo')return squadCounter(c,foes)
 if(b.mode==='Story'&&b.place==='victory'&&b.id===catalogByKey.summit.map&&b.objective==='duel')return summitCounter(c,b,foes)
 const west=b.mode==='Story'&&b.place==='r22'&&b.objective==='duel'
 const gym=gymCourt(b)
 // The middle rival and Rocket duels may bring five partners when a
 // trainer still has only three or four. Offer a real route out of that
 // deficit after the loss, leaving the pre-battle briefing uncluttered.
 if(gym==null&&!west&&b.mode==='Story'&&b.end==='loss'&&!b.wild&&b.objective==='duel'&&
  c.order.length<6&&foes.length>c.order.length&&foes.length>=3&&storyline.some(q=>
   !q.tutorial&&(q.rival||q.rocket||q.key==='gate')&&q.title===b.label&&q.place===b.place&&q.map===b.id&&q.objective===b.objective)){
  return squadCounter(c,foes)
 }
 if(!foes.length||!west&&gym==null)return
 const front=foes.slice().sort((a,b)=>a.index-b.index).slice(0,b.fieldLimit)
 const rate=(m,index)=>{
  const pairs=front.map(foe=>compareTypes(m,foe))
  const hits=pairs.filter(p=>p.out?.mult>1)
  const danger=pairs.find(p=>p.back?.mult>1)?.back
  return {m,index,hits,danger,score:hits.length*4+hits.filter(p=>p.out.same).length+
   pairs.filter(p=>p.back?.mult<1).length+(m.level-front[0].level)*.3}
 }
 if(!front.length)return
 if(gym===7&&b.weather==='Sandstorm'){
  const plan=sandCounter(c,front)
  if(plan)return plan
 }
 // A single move that covers two leads can leave the third unchecked.
 // Only call a matchup covered if a healthy partner near the target's
 // level can attack it effectively without taking extra damage in return.
 const covered=(foe,mult=2)=>c.order.some(i=>{
  const m=c.box[i]
  if(m.condition===0||m.level<foe.level-6)return false
  const pair=compareTypes(m,foe)
  return pair.out?.mult>=mult&&!(pair.back?.mult>1)
 })
 const gaps=front.filter(foe=>!covered(foe))
 // A Grass hit can cover Misty's opening three yet leave Gyarados
 // entirely to one fragile Rock user. Check the announced reserves for
 // a quadruple weakness when the leads already have answers.
 const route=b.gym&&routes[gym]
 const reserve=!gaps.length&&route&&foes.find(foe=>foe.index>=b.fieldLimit&&
  effectiveness(moves[route[2]],foe)>=4&&!covered(foe,4))
 if(reserve)gaps.push(reserve)
 if(!gaps.length)return
 // Keep a well-matched current team intact. Look in storage before
 // recommending a trip, and check actual moves in both directions.
 const ready=(m,i)=>{
  if(m.condition===0||m.level<front[0].level-6)return
  const v=rate(m,i)
  if(v.danger)return
  const hit=gaps.map(foe=>compareTypes(m,foe)).find(pair=>pair.out?.mult>=(reserve?4:2)&&(!reserve||!(pair.back?.mult>1)))
  if(hit)return {...v,move:hit.out.move.name}
 }
 const risk=best&&rate(best.m,best.index).danger?.move.type
 const stored=c.box.map((m,i)=>!c.order.includes(i)&&ready(m,i)).filter(Boolean)
  .sort((a,d)=>d.score-a.score||d.m.level-a.m.level)[0]
 if(stored)return {index:stored.index,m:stored.m,move:stored.move,risk,...(reserve?{reserve}:{})}
 const partner=front.find(v=>rivalRoutes[v.id])
 // One lead partner is enough for the early duel. Once the player has
 // a safe answer for the rival’s starter, avoid sending them back out.
 if(!freeSpaces(c)||west&&partner&&!gaps.includes(partner))return
 const choices=west?[partner&&rivalRoutes[partner.id],electric,water,rock,spearow,fire]:[routes[gym]]
 for(const [id,place,move] of new Set(choices.filter(Boolean))){
  const p=landmarks[place]
  if(c.order.some(i=>c.box[i].id===id)||!availablePool(c,p).includes(id)||trailTo(c,place).blocked)continue
  if(!getLearn({id,level:5}).includes(move)||!gaps.some(foe=>effectiveness(moves[move],foe)>1))continue
  if(west&&front.some(foe=>compareTypes({id,level:5,moves:[move]},foe).back?.mult>1))continue
  return {id,place,where:p.name,move,risk,name:species[id].name,...(reserve?{reserve}:{})}
 }
}

// The result should explain a real hit and give a response possible with
// this team. A captured partner, a fainted reserve or a TM in the Bag
// cannot be offered as a ready answer.
export function oakResponse(c,b){
 const hit=b.report?.[1]?.last||b.report?.[1]?.best
 if(!hit||b.end!=='loss')return
 const foe=b.units.find(v=>v.uid===hit.user)
 const move=hit.move===struggle.name?struggle:moves[hit.move]
 const party=c.order.map(i=>c.box[i]).filter(p=>p.condition!==0)
 const choices=party.map(m=>{
  const {out:reply,back}=compareTypes(m,foe)
  const risk=effectiveness(move,species[m.id])
  // Prefer an actual answer without another exposed weakness. Keep a
  // specific warning if every useful response has a dangerous tradeoff.
  const safe=(risk<1||reply?.mult>1)&&risk<=1&&!(back?.mult>1)
  return {m,risk,reply,back,safe}
 })
 const strength=e=>e.reply?.mult||0
 const best=choices.sort((a,d)=>Number(d.safe)-Number(a.safe)||a.risk-d.risk||strength(d)-strength(a))[0]
 if(!best)return
 const {m,reply,risk,back}=best,name=m.nickname||species[m.id].name
 const intro=foe.name+' used '+hit.move+' for '+hit.hp+' HP. '
 const cover=!risk?name+' is immune to that move. ':risk<1?name+' resists it. ':''
 const offense=reply?.mult>1?name+' can answer '+foe.name+' with a super effective '+reply.move.name+'. ':''
 const front=b.units.filter(v=>v.side&&v.index!=null&&v.index<b.fieldLimit)
  .map(v=>v.original?{...v,...v.original}:v)
 let advice=''
 if(!cover&&!offense)advice='Try Guard before the hit. It halves incoming damage.'
 else if(back?.mult>1)advice='Watch out for '+back.move.name+'. It hits '+name+' for extra damage.'
 else if(!offense){
  const danger=front.map(v=>({v,hit:compareTypes(m,v).back})).find(d=>d.hit?.mult>1)
  if(!front.some(v=>v.uid===foe.uid)||b.mode==='League')advice='Keep '+name+' ready for '+foe.name+'.'
  else if(danger)advice='Watch out for '+danger.v.name+'’s '+danger.hit.move.name+'.'
  else advice=party.slice(0,b.fieldLimit||1).includes(m)?'Keep '+name+' up front.':'Try leading with '+name+'.'
 }
 const tip=(intro+cover+offense+advice).trim()
 if(gymCourt(b)==null)return tip
 const exposed=front.length&&party.find(ally=>front.every(v=>compareTypes(ally,v).back?.mult>=4))
 if(!exposed)return tip
 const who=exposed.nickname||species[exposed.id].name
 return tip+' '+(front.length===1?'Their lead':'Each opposing lead')+' can hit '+who+' for 4× damage.'
}
