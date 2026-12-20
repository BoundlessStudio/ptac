import {active,alive,effectiveness,validTarget,where,ballChoices,itemMove,startDamage} from '../combat.js'
import {moves,balls} from '../rules.js'
import {species,getLearn,derive} from '../roster.js'
import {blockedCatch,boxFull,freeSpaces} from '../capacity.js'
import {innateBlock} from '../conditions.js'
import {readMoves} from '../move-reading.js'
import {worldOpen} from './travel.js'
import {fullHealthSurvey} from '../trails.js'

const swipe=moves['False Swipe']
const label=m=>m.nickname||m.name||species[m.id].name
const noHit=s=>effectiveness(swipe,s)?'':s.name+' is a Ghost type. False Swipe won’t hit it! '
const safe='Check the damage preview. If the hit could make it faint, throw a ball instead.'

// The Pokédex is a plan for a future outing. A move borrowed during Oak’s
// lesson is not necessarily available to that partner on an expedition.
export function outingTip(c,s,team){
 if(!freeSpaces(c))return boxFull
 if(!balls.some(k=>c.bag[k]>0))return 'Your Bag is out of balls. Get some at a Poké Mart before you go.'
 const awake=team.filter(m=>!m.fieldAilments?.sleep)
 const stop=noHit(s)
 if(!stop){
  const ready=awake.find(m=>m.moves.includes(swipe.name))
  if(ready)return label(ready)+' has False Swipe ready. It leaves at least 1 HP. Watch out for burns and poison!'
  const learner=worldOpen(c)&&awake.find(m=>getLearn(m).includes(swipe.name))
  if(learner)return 'The Move Reminder can teach '+label(learner)+' False Swipe for free. It leaves at least 1 HP.'
 }
 if(!innateBlock(s,'sleep'))for(const m of awake){
  const sleep=m.moves.map(k=>moves[k]).find(k=>k?.effect==='sleep'&&k.c<=derive(m).cap&&effectiveness(k,s))
  if(sleep)return stop+label(m)+' knows '+sleep.name+'. Check who it will hit. A sleeping Pokémon is easier to catch.'
 }
 return stop+safe
}

// Never suggest an attack based on the PC, an empty EP bar or a species
// chart alone. Use the same exact aim and ally warnings as the attack tray.
// The battle assigns a mark to the first opponent even on a normal hunt.
// Only a capture lesson uses that mark. A trail can name a different
// individual, including a second Pokémon of the same species.
export function catchSubject(b,id){
 const uid=b.objective==='capture'?b.mark:b.trailUid
 const focus=b.units.find(v=>v.uid===uid&&v.side&&v.wild&&!v.reserve)
 if(focus&&(!id||focus.id===id))return focus
 return alive(b).find(v=>v.side&&v.wild&&(!id||v.id===id))
}
export function catchResult(b,target){
 if(b.captured.includes(target.uid))return 'You caught '+target.name+'! Win or choose Run to bring it home.'
 if(!target.hp)return target.name+' fainted. Win the battle to finish this outing.'
}
export function liveCatchTip(b,u,id,c){
 const target=catchSubject(b,id)
 if(!target)return
 const result=catchResult(b,target)
 if(result)return result
 if(blockedCatch(b))return 'You have no room for another catch on this trip. Check PC Storage when you return.'
 if(b.lesson!=null)return 'Follow the highlighted step in this lesson. You can practice catching on Route 1.'
 if(!u||u.side||u.npc||u.reserve||u!==active(b)||b.replacement||b.end||u.status.recharge||!u.hp)
  return 'Check the turn order. Wait for a partner who can act before trying to catch '+target.name+'.'
 if(!balls.some(k=>b.bag[k]>0))return 'Your Bag is out of balls. Get more at a Poké Mart before the next hunt.'
 const choices=ballChoices(b,u,target)
 if(!choices.length)return 'Check the marked Pokémon. You can’t catch '+target.name+' in this battle.'
 const canThrow=choices.some(k=>validTarget(b,u,itemMove(k.name),where(b,target)))
 const toss=canThrow?'You can throw a ball now.':u.moved?'You’re out of range. Check again next turn.':'Move into throwing range when it’s safe.'
 const s=target.status
 if(startDamage(b,target)>0)return target.name+' could lose more HP on its turn! '+toss
 if(c&&target.hp===target.max&&fullHealthSurvey(c,b.place)&&b.bag['Net Ball'])
  return 'For the survey, try a Net Ball on '+target.name+' while it still has all its HP. '+toss
 if(s.sleep||target.hp===1)return target.name+(s.sleep?' is asleep. ':' has just 1 HP. ')+toss
 const rows=readMoves(b,target.uid,false).rows.filter(row=>row.hit&&!row.hit.ko&&!row.risk&&!row.blocked)
 const stop=noHit(target)
 if(!stop&&rows.some(r=>r.m.name===swipe.name&&r.hit.delta<0))
  return u.name+' can use False Swipe on '+target.name+'. It leaves at least 1 HP.'
 const rest=rows.find(r=>r.m.effect==='sleep'&&r.hit.added.includes('sleep'))
 if(rest)return stop+u.name+' can try '+rest.m.name+' now. Sleep makes a catch easier.'
 return stop+'Check the damage preview before attacking. '+toss
}
