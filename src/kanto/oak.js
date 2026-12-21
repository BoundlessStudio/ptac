// Advice follows the current board. No lesson locks a battle command.
import {active,unit,alive,actions,where,validTarget,forecast,affordable,itemMove,reserves,switchPlan,movement} from '../combat.js'
import {canCompare} from '../positions.js'
import {preview} from '../planning.js'
import {dist} from '../boards.js'
import {followThrough} from '../teamwork.js'
import {setupStats} from '../assists.js'
import {esc,btn,ico} from '../icons.js'
import {person} from '../portraits.js'

import {createMon} from '../roster.js'
import {canRun,encounter,newCampaign} from '../campaign.js'
import {catalogByKey,contextOf} from '../story.js'
import {firstId} from '../trainer.js'

// Teach a safe return only at a real choice on the player's turn. Do
// not suggest leaving a tracked partner or a wild shiny still on the field.
export function offerReturn(c,b,ctx){
 return !!(ctx?.expedition&&b.captured.length&&!c.badges.length&&(!c.expeditions||c.box.length<=3)&&canRun(b,ctx)&&
  !b.units.some(v=>v.wild&&v.hp&&!v.left&&!v.reserve&&(v.luminous||v.uid===b.trailUid)))
}

// Rehearsals have their own starter, supplies and progress. Preserve the
// actual trainer and starter choice even when that partner has evolved.
export function replayLesson(c,key){
 // The forest exercise has a repeatable turn order. Both partners can
 // act before Weedle moves. The live request still uses the trainer's party.
 const sim=newCampaign(key==='forest'?43:c.seed,firstId(c))
 sim.trainer=c.trainer
 if(key==='catch2')sim.grassPick=c.grassPick??c.meadowPick??19
 const q=catalogByKey[key==='forest'?'forestClinic':key]
 if(['catch2','relay','forest'].includes(key)){
  sim.box.push(createMon(16,4));sim.order.push(1)
 }
 if(['relay','forest'].includes(key)){sim.box.push(createMon(19,4));sim.order.push(2)}
 if(key==='forest'){
  sim.order=[2,1,0]
  // Gust is super effective against Weedle but doesn't use Defense.
  // Practice with Pidgey's level-up Tackle in its place.
  sim.box[1].moves=['Tackle',...sim.box[1].moves.filter(k=>k!=='Tackle').slice(0,3)]
 }
 const ctx={...contextOf(q),intro:true,replay:true}
 const b=encounter(sim,ctx)
 if(key==='forest'){
  // Pidgey on the northern bank can reach Weedle from high ground.
  b.units.find(u=>!u.side&&u.id===16).i=2*b.w+4
  unit(b,b.mark).i=4*b.w+5
  b.pairDrill=true
 }
 return {b,ctx}
}

export const lessons={
 duel:['First steps','Pallet Town','Movement, attack previews and turn order'],
 catch:['A first catch','Route 1','Weaken a wild Pidgey and throw a Poké Ball'],
 catch2:['Choose a trail','Route 1 meadow','Catch a moving partner and watch for a counterattack'],
 relay:['Rest and switch','Route 1 meadow','Use a reserve to recover energy'],
 city:['Life in town','Viridian City','Center, Mart, PC and Move Reminder'],
 forest:['Working together','Viridian Forest','Status, terrain and coordinated attacks']
}
export function noteAction(b,u,events,{auto=false,previewed=false,positioned=false,step,from}={}){
 if(!b.tutorial||u.side||u.npc)return
 const state=b.coach??={}
 const walk=events.find(e=>e.type==='walk'&&e.uid===u.uid&&!e.style)
 const cast=events.find(e=>e.type==='cast'&&e.uid===u.uid)
 const capture=events.find(e=>e.type==='capture'&&e.uid===u.uid)
 if(walk&&!auto){
  state.moved=true
  state.otherStep=step!=null&&u.i!==Number(step)
  state.climbed=from!=null&&b.tiles[u.i].h>b.tiles[from].h
 }
 if(cast)state.acted=true
 if(capture)state.thrown=!capture.success
 if(auto)return
 const landed=cast&&events.some(e=>e.type==='hp'&&e.amount>0&&unit(b,e.uid)?.side)
 if(landed&&previewed)state.confirmed=true
 if(landed&&previewed&&positioned&&state.moved)state.placed=true
 if(cast&&events.some(e=>e.type==='hp'&&e.uid===b.mark&&e.amount>0))state.weakened=true
 if(capture?.success&&capture.target===b.mark)state.caught=true
 if(events.some(e=>e.type==='recall'&&e.uid===u.uid))state.recalled=true
 if(state.recalled&&landed&&b.relayHit)state.relay=true
 if(landed&&(b.pairHit||b.report?.[0]?.assists))state.paired=true
}

// Completing a story encounter and demonstrating the lesson are distinct.
// Skips, Auto and success with another tactic never block the next stop.
export function lessonResult(b){
 const s=b.coach||{}
 if(!b.tutorial||s.quiet||!b.end)return
 const outcome=(shown,message)=>({shown:!!shown,message})
 switch(b.tutorial){
  case 'duel':
   if(s.placed)return outcome(true,(s.otherStep?'Your route worked, too. ':'')+'You moved into reach and checked the hit before committing. Watch the next portrait to plan your reply.')
   if(s.confirmed)return outcome(false,'You let your rival approach and landed a hit. Next time, walk around to the side and compare the forecast.')
   return outcome(false,'Even a short match teaches us something. Move to a blue tile, then check how much damage your move will do.')
  case 'catch':case 'catch2':
   if(s.caught&&s.weakened)return outcome(true,'Lowering its HP helped that throw. You kept your target conscious and gave it a chance to join you.')
   if(s.caught)return outcome(false,'You caught it without a weakening move! That can work, too. Lowering HP first usually saves Poké Balls.')
   return outcome(false,b.end==='win'?'Your target is safe. Try weakening it yourself in practice, then compare the catch percentage.':'You can try again. Keep the marked Pokémon conscious and use a ball when it’s in reach.')
  case 'relay':
   if(s.relay)return outcome(true,'You switched and landed a hit. A tired partner regains energy while it rests in its Poké Ball.')
   return outcome(false,'A healthy reserve lets you switch before moving. Try recalling a tired partner and landing a hit with the new team.')
  case 'forest':
   if(s.paired)return outcome(true,'You used one partner’s setup to help the next attack. Open the battle breakdown to see both moves.')
   return outcome(false,b.end==='win'?'You cleared the path your own way. Practice with my two partners to try a Defense drop and a physical follow-up.':'Try Tail Whip before a physical attack. You can borrow my practice team to see the timing.')
 }
}
const hint=(title,text,cmd='',cell)=>({title,text,cmd,cell})
// Keep a named way to select the same square without pointing at the 3D board.
const walkHint=(title,parts,cell)=>({...hint(title,parts.join('gold footprints'),'',cell),walk:parts})
// Use the same forecast as the player. An opening can disappear if a foe
// moves or the trainer switches, so never queue the suggested second move.
function pairPlay(b,u,foes,aim){
 if(b.tutorial!=='forest')return
 const follow=followThrough(b,u)
 if(follow&&(!aim||follow.move===aim.name)){
  const move=actions(u,b).find(m=>m.name===follow.move)
  const foe=unit(b,follow.targets[0])
  const drop=follow.bonus==='defenseDown'?'Defense':follow.bonus==='spDefenseDown'?'Sp. Def':''
  if(move&&foe&&b.pairDrill&&drop==='Defense'&&where(b,u).h>where(b,foe).h&&follow.i===foe.i)
   return {move,foe,title:'Follow up with '+move.name,text:'Tail Whip lowered Defense. Strike from high ground to add more damage. Look for both in the preview.'}
  if(move&&foe&&follow.i===foe.i)return {move,foe,title:'Follow up with '+move.name,
   text:drop?follow.first+' lowered '+foe.name+'’s '+drop+'. Use a '+move.category.toLowerCase()+' attack while it lasts.':
    follow.first+' set up '+move.name+'. Compare the damage preview before you commit.'}
 }
 for(const move of aim?[aim]:actions(u,b)){
  if(!setupStats[move.effect]||!affordable(u,move))continue
  for(const foe of foes){
   const p=preview(b,u,move,where(b,foe))
   const next=p?.follow
   if(next?.bonus!==move.effect||!next.targets.includes(foe.uid)||p.risks.length||p.objectiveRisk)continue
   const stat=move.effect==='defenseDown'?'Defense':'Sp. Def'
   return {move,foe,title:'Set up '+next.name,
    text:move.name+' lowers '+foe.name+'’s '+stat+'. Check when '+next.name+' can follow with '+next.move+'.'}
  }
 }
}
export function recommendation(app){
 const b=app.b,u=active(b),mode=app.mode,state=b.coach||{}
 const wild=b.tutorial==='catch'||b.tutorial==='catch2'
 if(!u)return
 const foes=wild?[unit(b,b.mark)]:alive(b).filter(v=>v.side).sort((v,w)=>dist(where(b,u),where(b,v))-dist(where(b,u),where(b,w)))
 let v=foes[0]
 if(!v)return
 const action=actions(u,b).filter(m=>affordable(u,m)&&m.p>0&&m.r>=1)
 // A legal splash can still hurt a friend. Use the live preview, including
 // knockback, before suggesting a move and retain the chosen target on aim.
 const pair=pairPlay(b,u,foes,mode==='aim'?app.skill:null)
 let move=action[0],best=0
 if(pair){move=pair.move;v=pair.foe;best=1}
 else if(!wild){
  for(const foe of foes)for(const m of mode==='aim'?[app.skill]:action){
   const read=preview(b,u,m,where(b,foe))
   if(!read||read.risks.length||read.objectiveRisk)continue
   const damage=-(read.rows.find(r=>r.uid===foe.uid)?.delta||0)
   if(damage>best){best=damage;move=m;v=foe}
  }
 }
 const target=where(b,v),pos=where(b,u)
 const swipe=action.find(m=>m.name==='False Swipe')
 const safe=swipe||action.find(m=>m.name==='Quick Attack'&&forecast(b,u,m,v).power<v.hp)
 if(wild)move=safe
 const weakened=wild&&v.hp<=v.max*(state.thrown?.22:.63)
 const skill=wild&&(weakened||!safe)?itemMove('Poké Ball'):move
 const inReach=wild?skill&&validTarget(b,u,skill,target):best>0
 if(mode==='aim'){
  if(app.target!=null&&app.projection){
   if((wild||b.tutorial==='duel')&&app.skill.target!=='ally'&&!app.projection.cells.includes(v.i)&&validTarget(b,u,app.skill,target)){
    const cue=app.points?.has(v.uid)?'aimAt:'+v.uid:''
     return hint('Check your aim','That square misses '+v.name+'. Tap the marked Pokémon'+(cue?' or its picture next to Target':'')+'.',cue,v.i)
   }
   if(app.projection.risks?.length||app.projection.objectiveRisk)return hint('Check the warning','That could hurt a partner or knock out the catch target. Go back to try another move.','back')
   if(app.skill.target==='wild')return hint('Ready to throw','The percentage is your chance on this throw. Tap Throw when you’re ready.','confirm')
   if(pair&&app.projection.cells.includes(v.i))return hint(pair.title,pair.text,'confirm')
   const row=app.projection.rows?.find(r=>r.uid===v.uid)
   if(wild&&row?.afterCatch&&!row.delta&&row.added.includes('paralysis'))
    return hint('PAR means paralysis','It slows '+v.name+' and can make it easier to catch. Check the percentage before you confirm.','confirm')
   return hint('Read the preview',app.projection.rows?.some(r=>r.delta)?
    'Check the HP changes before you confirm the move.':
    'Check what '+app.skill.name+' will do before you confirm.','confirm')
  }
  const legal=validTarget(b,u,app.skill,target)
  const cue=app.points?.has(v.uid)?'aimAt:'+v.uid:''
  if(!legal&&wild&&app.skill.target==='wild'){
   const canThrow=canCompare(b,u,app.skill)&&[...movement(b,u).keys()].some(i=>validTarget(b,u,app.skill,target,b.tiles[i]))
   if(canThrow)return hint('Move into range','Tap Compare positions to find a spot to throw from. Walking won’t use a ball.','compare')
   const next=!u.moved?'Walk closer to '+v.name:u.undo&&!u.status.recharge?'Undo your step and try another path':'choose End Turn and wait for a closer shot'
   return hint('Out of reach','Close the panels, then '+next+'.','back')
  }
  return legal?hint('Choose a target','Tap '+v.name+' on the board'+(cue?' or its picture next to Target':'')+(app.skill.target==='wild'?' to see your catch chance.':' to preview the move.'),cue,v.i):
   hint('Check the range','The colored squares show where this move can reach. Go back if you need a closer position.','back')
 }
 if(mode==='capture')return hint('Choose a Poké Ball',wild?'These are my practice supplies. Aim at '+v.name+', then check the catch chance.':'Save your Poké Balls for the wild.','aim:Poké Ball')
 if(mode==='guard')return hint('Choose a facing','Guard reduces incoming damage. Face the opponent to protect your back.')
 if((mode==='move'||mode==='skills')&&b.tutorial==='relay'&&!state.swapped&&reserves(b,u).length){
  if(u.moved&&u.undo&&!u.status.recharge)return hint('Switch before moving','Tap Undo to take back your step, then choose Switch.','move')
  if(reserves(b,u).some(p=>switchPlan(b,u,p)?.reason===''))return hint('Rest a partner',u.name+' has '+u.energy+'/'+u.cap+' EP. Choose Switch before walking. Your partner can regain energy in its Poké Ball.','switch')
 }
 if(mode==='skills'){
  if(pair)return hint('Try '+skill.name,pair.text,'aim:'+skill.name,v.i)
  if(skill?.item&&validTarget(b,u,skill,target))return hint('Time for a catch',state.weakened?'That hit lowered its HP. Check the higher catch chance and try a Poké Ball.':v.name+' is in reach of a throw. Choose Catch, then a Poké Ball.','capture',v.i)
  if(inReach&&u.moved&&state.moved&&b.tutorial==='duel')return hint('Try '+skill.name,
   state.climbed?'You climbed into reach. Higher ground can add damage. Check the preview.':
   state.otherStep?'That route works, too! You’re close enough to use '+skill.name+'. Compare the HP numbers.':
   'You moved into reach. Check the damage, then choose whether to commit.','aim:'+skill.name,v.i)
  if(inReach)return hint('Try '+skill.name,wild&&swipe?'False Swipe always leaves at least 1 HP. It’s safe to use before a catch.':'The move list compares type matchups. Super effective hits harder. Resisted hits for less.','aim:'+skill.name,v.i)
  if(wild&&skill&&!skill.item){
   const other=action.find(m=>{
    if(m===skill||!validTarget(b,u,m,target))return false
    const read=preview(b,u,m,target)
    const hit=read?.rows.find(r=>r.uid===v.uid)
    return hit?.delta<0&&-hit.delta<v.hp&&!read.risks.length&&!read.objectiveRisk
   })
   const option=other?'Check '+other.name:validTarget(b,u,itemMove('Poké Ball'),target)?'Try Catch':''
   return hint(skill.name+' can’t reach',(option?option+' or ':'')+(u.moved?'End Turn to wait for a closer shot.':'Walk closer to '+v.name+'.'),u.moved?'wait':'move')
  }
  const indirect=app.matchRead?.best
  if(!wild&&indirect&&!indirect.direct)return hint('Try '+indirect.m.name,'This move can hit '+app.matchRead.v.name+' indirectly. Check the preview before you confirm.','aim:'+indirect.m.name)
  if(u.moved)return hint('Just out of reach','Choose End Turn. The portraits at the top show who acts next.','wait')
  if(b.tutorial==='duel'&&skill)return hint(skill.name+' can’t reach','Tap Walk, then the gold footprints to get closer to '+v.name+'.','move')
  return hint('Change your position','Choose Walk to get closer to '+v.name+'.','move')
 }
 if(mode!=='move')return
 const resting=b.tutorial==='relay'&&state.swapped&&reserves(b,u).find(p=>p.deployed)
 const energy=resting?resting.name+' now has '+resting.energy+'/'+resting.cap+' EP in its Poké Ball. ':''
 if(b.tutorial==='relay'&&state.swapped&&!state.acted&&inReach)return hint('A fresh partner',energy+'Land a hit with either partner to finish.','skills')
 if(pair)return hint(pair.title,pair.text,'skills',v.i)
 if(b.tutorial==='forest'&&!state.acted&&inReach)return hint('Look at the turn order','Check who acts next. Lowering Defense helps a physical attack. A partner on high ground may have more reach.','skills',v.i)
 if(b.tutorial==='duel'&&!u.moved&&skill){
  const hits=t=>validTarget(b,u,skill,target,t)?forecast(b,u,skill,v,t).power:0
  const spot=[...app.paths.keys()].map(i=>b.tiles[i]).sort((a,d)=>hits(d)-hits(a))[0]
  if(spot&&hits(spot)>hits(pos))return walkHint('Find an opening',state.moved?
   ['Attacks from the side, behind or higher up deal extra damage. Try the ','.']:
   ['Hold a blue tile to check for danger. Tap the ',' to line up your first attack.'],spot.i)
 }
 if(inReach){
  if(skill.item)return hint(state.thrown?'Try again':'Try a catch',state.thrown?'It broke free. Your practice balls are ready for another throw.':'The lower its HP, the better your chances. Choose Catch to try a throw.','capture',v.i)
  return hint('Within reach',wild?(swipe?'Choose Moves. False Swipe can weaken '+v.name+' without knocking it out.':'Choose Moves. Check the preview to make sure '+v.name+' can take one more hit.'):'You can reach '+v.name+' from here. Open Moves to check the attack.','skills',v.i)
 }
 if(!u.moved&&app.paths.size){
  const nearest=[...app.paths.keys()].map(i=>b.tiles[i]).filter(t=>t!==pos&&!t.burn&&t.kind!=='lava').sort((a,d)=>{
   const score=t=>dist(t,target)*4-t.h-(skill&&validTarget(b,u,skill,target,t)?40:0)
   return score(a)-score(d)
  })[0]
  if(nearest){
   if(b.tutorial==='relay'&&state.swapped&&!state.acted)
    return walkHint('A fresh partner',[energy+'Walk to the ',', then land one hit to finish.'],nearest.i)
   return walkHint('Move closer',b.tutorial==='forest'?
    ['High ground can add reach and damage. Compare the ',' with a lower tile.']:
    [b.tutorial==='duel'?'Hold a blue tile to check for danger. Tap the ':'The blue squares show where you can walk. Tap the ',' to get closer to '+v.name+'.'],nearest.i)
  }
 }
 if(wild&&validTarget(b,u,itemMove('Poké Ball'),target))return hint('A little farther','You can throw now, or wait until you can weaken '+v.name+'.','capture',v.i)
 return hint('Let them approach','You’re still out of reach. End your turn to restore energy and let the next Pokémon act.','wait')
}
export function renderGuidance(app){
 const b=app.b
 if(!b?.tutorial||!lessons[b.tutorial])return
 const hud=app.hud,old=hud.querySelector('.oak-coach')
 if(app.acting||app.frame||app.auto||!app.player()||b.coach?.quiet||app.positions||b.end){old?.remove();return}
 const tip=recommendation(app)
 if(!tip){old?.remove();return}
 const cue=tip.cmd
 const kind=app.mode==='aim'?'preview':app.mode
 const key=b.tutorial+'-'+kind+'-'+cue+'-'+tip.cell+'-'+tip.title+'-'+tip.text+(tip.walk?'-'+active(b).uid:'')
 if(old?.dataset.coachText!==key){
  old?.remove()
  const box=document.createElement('aside')
  box.className='oak-coach '+kind
  box.dataset.coachText=key
  box.dataset.cue=cue
  if(tip.cell!=null)box.dataset.cell=tip.cell
  box.setAttribute('aria-live','polite')
  const detail=tip.walk?esc(tip.walk[0])+btn('oakWalk:'+tip.cell,'gold footprints','oak-walk','Move '+active(b).name+' to the gold footprints')+esc(tip.walk[1]):esc(tip.text)
  box.innerHTML=person(0,53)+`<div><b>${esc(tip.title)}</b><p>${detail}</p></div>${btn('oakSkip','Skip'+ico('SkipForward',13),'oak-dismiss','Skip lesson')}`
  if(kind==='skills'&&['wait','move','capture','switch'].includes(cue)){
   const action={wait:'End Turn',move:active(b).moved?'Undo':'Walk',capture:'Catch',switch:'Switch'}[cue]
   box.querySelector('div').insertAdjacentHTML('beforeend',btn(cue,action,'oak-quick gold oak-lit'))
  }
  hud.append(box)
 }
 for(const el of [app.hud,app.float]){
  el.querySelectorAll('.oak-lit').forEach(x=>x.classList.remove('oak-lit'))
  if(cue)el.querySelector('[data-act="'+CSS.escape(cue)+'"]')?.classList.add('oak-lit')
 }
 return tip.cell
}
