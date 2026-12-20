// Only read a running battle here. A campaign mission can still be marked
// incomplete long after its cage opens or its first barrier falls.
import {stageOf} from '../battle-stats.js'
import {taskRules} from '../task-rules.js'
import {bannerState,progressText,travelPartner,roundLimit} from '../objectives.js'
import {goalTitle,active} from '../combat.js'
import {barrierUp} from '../barriers.js'
import {requests,storyline} from '../story.js'
import {species} from '../roster.js'

export function battleQuest(b,ctx){
 if(!b?.units||b.end||ctx?.expedition||ctx?.league!=null||ctx?.kind)return
 return ctx?.main!=null?storyline[ctx.main]:ctx?.side!=null?requests[ctx.side]:undefined
}
export function fieldTask(b){
 const {action,tip,loss}=taskRules(b)
 const title=goalTitle(b)||'Current turn',v=b.units.find(u=>u.uid===b.mark)
 let progress=progressText(b),next=action||'Check the turn order before your next move.',help=tip
 if(b.tutorial==='duel'){
  const partner=b.units.find(u=>!u.side&&!u.npc),rival=b.units.find(u=>u.side)
  progress=partner.name+' · '+partner.hp+'/'+partner.max+' HP · '+rival.name+' · '+rival.hp+'/'+rival.max+' HP'
  next='Get '+rival.name+' down to '+Math.floor(rival.max/2)+' HP or less before '+partner.name+' reaches half HP.'
 }else if(b.tutorial==='relay'){
  progress=b.coach?.swapped?'Switched partners':'Practice switch'
 }else if(b.pairDrill){
  const setup=b.units.find(u=>!u.side&&u.hp&&!u.reserve&&u.assist?.move==='Tail Whip')
  const target=setup&&b.units.find(u=>u.hp&&u.side&&stageOf(u,'defense')<0&&setup.assist.targets.includes(u.uid))
  if(target)next='Try a physical attack on '+target.name+' while its Defense is down.'
 }else switch(b.objective){
  case 'capture':
   if(v){
    progress=v.name+' · '+v.hp+'/'+v.max+' HP'
    if(v.hp<v.max)help='It’s hurt. Check your chance to catch it before you risk another hit.'
    if(v.hp===1)help='It has just 1 HP. Don’t hit it again! Check your throw range.'
   }
   break
  case 'rescue':
  case 'escort':{
   const friend=travelPartner(b)
   if(friend){
    progress=species[friend.id].name+' · '+friend.hp+'/'+friend.max+' HP'
    next='Protect '+species[friend.id].name+' until it reaches the blue flag.'
   }else if(b.rescue)progress='Still in the Poké Ball'
   break
  }
  case 'control':{
   const flag=bannerState(b)
   progress=flag.text+' · '+progress+' rounds'
   next=flag.secure?'Keep a partner on or beside the flag until the round ends. Keep opponents out!':
    flag.opposed?'Get the opponents away from the flag. End the round with a partner on or beside it.':action
   break
  }
  case 'guard':
  case 'block':
  case 'survive':progress+=' rounds complete';break
  case 'sneak':progress+=' alarms';break
  case 'escape':progress='Round '+b.round+' of '+roundLimit(b);break
  case 'siege':
   if(b.barrier&&!barrierUp(b))progress='Barrier down · '+progress
   break
  case 'boss':
   if(v)progress=v.name+' · '+v.hp+'/'+v.max+' HP'
   break
 }
 if(b.replacement)next='Your partner fainted. Choose a healthy Pokémon to take its place.'
 return {title,progress,next,help,loss}
}

export function battleStep(b){
 const {progress,next}=fieldTask(b)
 return progress?progress+'. '+next:next
}
export function turnTip(b){
 if(b.replacement)return 'Compare the matchups before choosing your next partner.'
 const u=active(b)
 if(!u?.hp||u.side||u.npc)return 'Watch where they move. Check who gets the next turn.'
 if(u.moved)return u.name+' has moved. Check which moves can reach from here.'
 return 'Select a blue square to check who can hit '+u.name+' there.'
}
