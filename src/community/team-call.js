// The League locks a copy of the party. During a match use the current
// battlefield instead. Neither the PC nor a previous kit can heal this team.
import {derive,health,species} from '../roster.js'
import {active,itemMove,medicinePlan,reserves,reviveEnergy,reviveTarget,switchPlan,validTarget,where} from '../combat.js'
import {ailment} from '../conditions.js'
import {conditionName} from '../battle-stats.js'
import {list} from '../kanto/wording.js'
import {homeTown} from '../kanto/atlas.js'
import {fieldCallAvailable} from '../kanto/milestones.js'
import {complete} from '../story.js'

export function teamNow(c,{b}={}){
 const field=b?.units&&!b.end?b:null
 const team=c.league?.squad||c.order.map(i=>c.box[i])
 const units=field?.units.filter(v=>!v.side&&!v.left&&!v.npc&&!v.escort&&v.index!=null)
 const live=units?.length?field:null
 const group=(live?units:team).map(m=>{
  const max=live?m.max:derive(m).max
  const hp=live?m.hp:health(m,max)
  const conditions=Object.keys(live?m.status:m.fieldAilments||{}).filter(ailment)
  const name=m.nickname||m.name||species[m.id].name
  return {m,name,hp,max,conditions}
 })
 const down=group.find(v=>!v.hp),sick=group.find(v=>v.hp&&v.conditions.length)
 const hurt=down||sick||group.filter(v=>v.hp<v.max).sort((a,z)=>a.hp/a.max-z.hp/z.max)[0]
 const ready=group.filter(v=>v.hp)
 const actor=live&&active(live)
 const canAct=actor?.hp&&!live.replacement&&live.lesson==null&&!live.practice&&!actor.status.recharge&&!actor.npc&&!actor.side
 const reserve=canAct&&reserves(live,actor).find(v=>switchPlan(live,actor,v)?.reason==='')
 const bag=live?.bag||c.league?.pack||c.bag
 const kit=c.league?.rematch?'League bag':'Bag'
 // Prefer the cheaper cure when the partner doesn't need HP. Ether is for battle only.
 const cures=sick?.hp===sick?.max?['Full Heal','Full Restore']:['Full Restore','Full Heal']
 const med=down?['Revive']:sick?(live?[...cures,'Ether']:cures):['Potion','Full Restore']
 const allowed=k=>{
  if(!live)return true
  if(!canAct)return false
  if(medicinePlan(live,hurt.m.uid,k))return true
  const tile=where(live,hurt.m)
  if(hurt.m.reserve||k==='Revive'&&reviveTarget(live,actor,tile)!==hurt.m)return false
  return validTarget(live,actor,itemMove(k),tile)
 }
 const item=hurt&&med.find(k=>bag?.[k]>0&&allowed(k))
 const center=!c.league&&!live&&complete(c,'relay')&&!c.puzzle&&homeTown(c)
 const rescue=!!(center&&hurt&&fieldCallAvailable(c))
 const care=rescue?'Choose Call Rescue for free healing right here. You get one call a day.':center?
  'Visit the Pokémon Center '+(center.id===c.place?'here ':'')+'in '+center.name+' for free healing.':''
 const stock=item?'You have '+bag[item]+' '+item+(bag[item]===1?'':'s')+' left in your '+kit+'.':''
 const empty=!med.some(k=>bag?.[k]>0)
 const noCare=empty?'Your '+kit+' has no '+med.join(' or ')+' left.':live?'Check who you can reach with medicine on your next turn.':'Check your Bag after the lesson.'
 const remedy=stock||care||noCare
 return {group,live,ready,down,sick,hurt,reserve,center,item,remedy,care,rescue}
}

const symptoms={
 burn:'burned',poison:'poisoned',snare:'limited to one step',sleep:'asleep',
 paralysis:'paralyzed',flinch:'flinching',seed:'losing HP to Leech Seed',
 bind:'trapped',toxic:'badly poisoned',confusion:'confused',
 pursuit:'a target for Pursuit',grounded:'grounded'
}
export function joyCall(c,party){
 const {hurt,care,remedy,live}=party
 if(!hurt)return 'Your whole party is healthy.'
 const condition=!hurt.hp?' fainted. ':hurt.conditions.length?' is '+list(hurt.conditions.map(k=>symptoms[k]))+'. ':' needs care. '
 return hurt.name+condition+(c.league||live?remedy:care||remedy)
}

export function attention({ready,hurt,reserve,live,item}){
 if(hurt){
  const {name,hp,max,conditions}=hurt
  if(!hp)return name+' has fainted. '+(item?'A Revive will bring it back with '+Math.ceil(max/2)+' HP'+(live?' and '+reviveEnergy(hurt.m)+' EP':'')+'.':'A Potion won’t work after a knockout.')
  const state=name+' has '+hp+' of '+max+' HP. '
  if(conditions.length){
   const what=list(conditions.map(conditionName))
   return state+(item?item+' clears '+what+'.':'A Potion won’t clear '+what+'.')
  }
  if(item==='Potion')return state+'A Potion will give it back '+Math.min(32,max-hp)+' HP.'
  if(item)return state+'A Full Restore will bring it back to full HP.'
  // Only the current partner can leave by switching. A hurt reserve is
  // already resting and switching a different partner won't protect it.
  if(live&&hurt.m.reserve)return state+'Keep it in its Poké Ball until you can heal it.'
  const swap=reserve&&hurt.m===active(live)&&reserve.hp*max>hp*reserve.max
  return state+(swap?'You can switch to '+(reserve.nickname||reserve.name)+' now.':'Watch the damage preview before you risk another hit.')
 }
 if(reserve)return 'You can switch in '+(reserve.nickname||reserve.name)+' now. Your partner will rest in its Poké Ball and get energy back.'
 if(live)return 'Check the turn order before you act. Keep an eye on the HP bars, too!'
 if(ready.length>3)return 'Keep a healthy partner in reserve. A tired teammate can rest in its Poké Ball and get energy back.'
 return 'All set! Watch those HP bars. I like to check them after every match.'
}

export function medicineTopic(c,party){
 const {down,sick,hurt,live,remedy}=party
 if(down)return ['Can I use a Potion?', 'A Potion can heal a sleeping Pokémon, but it won’t help after a knockout. '+down.name+' needs a Revive'+(party.center?' or a Pokémon Center.':'. '+remedy)]
 if(sick&&party.item==='Full Heal')return ['Will a Potion clear a condition?', 'A Potion only restores HP. Full Heal clears '+sick.name+'’s conditions without restoring HP.']
 if(sick&&party.item==='Ether')return ['Will a Potion clear a condition?', 'A Potion only restores HP. Ether can clear '+sick.name+'’s condition and restore energy in battle. It won’t heal HP.']
 if(sick)return ['Will a Potion clear a condition?', 'A Potion only restores HP. '+sick.name+' needs a Full Restore'+(party.center?' or a trip to the Pokémon Center.':'. '+remedy)]
 if(hurt)return ['What’s a Full Restore for?', 'It brings a Pokémon back to full HP and clears conditions like poison. If your partner fainted, use a Revive first.']
 if(c.league||live)return ['When should I use medicine?', 'Check your HP after a hit. A Potion can restore up to 32 HP, so save it until you need it.']
}
