// One set of instructions from the mission preview through the final turn.
// Pass the resolved mission before entry, the battle once a field exists.
import {species} from './roster.js'
import {travelPartner,roundLimit} from './objectives.js'
import {blockedCatch} from './capacity.js'
import {ballCount} from './balls.js'
import {barrierTip,barrierUp} from './barriers.js'

const protect={
 employees:'evacuation point',beacon:'survey lamp',viridian1:'medicine locker',
 saffron1:'generator',starterB:'outdoor ward',intercept:'emergency power supply'
}
// Older suspensions have only a location. Never assign a campaign prop to
// a challenge that happens to share a layout.
const protectedSites={silph:'employees',pewter:'beacon',viridian:'viridian1',saffron:'saffron1',plant:'intercept'}
const goal=(action,tip='',loss='')=>({action,tip,loss})
export function taskRules(q,canCatch){
 if(q.pairDrill)return goal('Use Tail Whip with Rattata, then hit the same target with a physical move on your next partner’s turn.','You can also win by defeating the team.')
 if(q.tutorial==='duel')return goal('Bring your rival’s partner down to half HP before yours gets there.','You can continue your journey either way.')
 if(q.tutorial==='relay')return goal(q.coach?.swapped?'Land a hit with either active partner.':'Switch before moving, then land a hit with either active partner.','Defeating the other team also counts.')
 switch(q.objective){
 case 'duel':
  return goal('Defeat all of the other Trainer’s Pokémon.','Trained Pokémon cannot be captured.')
 case 'capture':{
  const id=q.units?.find(v=>v.uid===q.mark)?.id||q.enemy?.[0]
  const name=id?species[id].name:'the marked Pokémon'
  return goal('Catch '+name+'.','Lower its HP to help the Poké Ball work. Check the damage before you hit!','You lose if it faints or you run out of Poké Balls.')
 }
 case 'defeat':{
  if(q.wild===false)return q.mode==='Battle Tower'?
   goal('Knock out the opposing team.','After the battle, you can invite one rival to join at full HP. Legendary Pokémon stay in the Tower.'):
   taskRules({objective:'duel'})
  const pier=q.key==='flute'||q.place==='r12'&&q.mode==='Story'
  const full=q.units&&blockedCatch(q)
  if(canCatch===false||full||q.units&&q.bag&&!ballCount(q.bag))
   return goal(pier?'Defeat Snorlax to clear the road.':'Defeat all the wild Pokémon.',
    full?'Your PC is full. You can’t make another catch.':q.units?'You can’t capture a Pokémon without a Poké Ball.':'Bring Poké Balls and leave space in your PC if you want to catch one.')
  return pier?goal('Catch Snorlax or defeat it to clear the road.','Bring Poké Balls if you want Snorlax on your team.'):
   goal('Catch or defeat every wild Pokémon.','You can capture some and knock out the rest.')
 }
 case 'rescue':
 case 'escort':{
  const id=q.rescue?.id||q.traveler||(q.units&&travelPartner(q)?.id)
  const free=q.objective==='rescue'&&!q.rescue?.uid
  if(free&&!id)return goal('Reach the flag or a square beside it to free the trapped Pokémon.','Other opponents can still be standing.')
  const name=id?species[id].name:'your friend'
  return goal((free?'End a turn on or beside the marked Poké Ball to free '+name+'. ':'')+
   'Protect '+name+' until it reaches the blue flag.',
   'It follows the gold route on its own. Keep the path open. Stand beside it to cut damage from moves by 35%.',
   'You lose if '+name+' faints or your team is defeated.')
 }
 case 'control':
  return goal('Hold the marked area for three rounds. End each round on or beside the flag with no opponents in that area.',
   'If both sides are there, the round won’t count. You keep the rounds you’ve won.')
 case 'guard':{
  const key=q.key||(['Request','Story'].includes(q.mode)&&(q.place==='viridian'&&q.label==='The last field team'?'starterB':protectedSites[q.place]))
  const thing=protect[key]?'the '+protect[key]+' at the blue beacon':'the blue beacon'
  const shield=!q.units||q.fieldLimit?'Stand on a shield beside it to halve the damage it takes. ':''
  return goal('Protect '+thing+' for five rounds.',shield+'Your own attacks can hit it too.','You lose if the beacon runs out of HP.')
 }
 case 'block':
  return goal('Keep opposing Pokémon off the blue gate for five rounds.','Use your team or a wall to block the way.','Even one opponent reaching the gate ends the battle.')
 case 'survive':
  return goal('Keep at least one Pokémon standing for five full rounds.','Watch the red arrows for new opponents.')
 case 'escape':{
  const limit=roundLimit(q)
  return goal('Get one Pokémon to the exit flag by the end of round '+(limit===5?'five':limit)+'.',
   limit===1?'Take the shortest safe path.':'The field collapses one column at a time.')
 }
 case 'siege':
  return q.barrier?goal(barrierUp(q)?'Break the '+q.barrier+' barrier, then destroy the red beacon.':'Destroy the red beacon.',barrierTip(q)):
   goal('Destroy the red beacon.','Aim a damaging move at the beacon or include it in the area of an attack.')
 case 'sneak':
  return goal('Reach the flag before the third alarm.','Crossing a striped square or ending a turn in sight sounds one alarm per turn. Sentries watch three squares ahead. Hide behind cover.')
 case 'boss':{
  const id=q.units?.find(v=>v.uid===q.mark)?.id||q.enemy?.[0]
  return goal('Defeat '+(id?species[id].name:'the marked Pokémon')+'. You can leave the other opponents alone.',
   'Damage from a hit stops at the next phase (about ⅔ or ⅓ HP). The boss gains +1 Attack and +1 Sp. Atk. Watch for field changes and new foes.')
 }
 default:return goal('')
 }
}
export const taskText=plan=>[plan.action,plan.tip,plan.loss].filter(Boolean).join(' ')
