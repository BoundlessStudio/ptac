import {partyCounter,gymCourt,gymTrail,opponents,counterOption} from './kanto/counters.js'
import {list} from './kanto/wording.js'
import {rainPartner,rainLevel} from './rain-advice.js'
import {landmarks,whereabouts} from './kanto/atlas.js'
import {fixedRange} from './kanto/populations.js'
import {capacity} from './mart.js'
export {counterOption}
import {gymLesson,gymFocus,teamTips} from './move-reminder.js'
import {enterLeague,leagueContext,leagueFormation} from './kanto/league.js'
import {remindAction,reminderLink,indigoLink,moveTargets} from './reminder-ui.js'
import {applyLineup} from './move-reminder.js'
import {runBattle,stageFor} from './challenges.js'
import {contract,encounter,price} from './campaign.js'
import {species,derive,health,getLearn,evolutionPlan} from './roster.js'
import {weatherRules,moves,fixedDamage} from './rules.js'
import {dampens} from './abilities.js'
import {catalogByKey} from './story.js'
import {applyItemPlan,itemPlan,inactiveGear} from './bag.js'
import {sharedWeakness,compareTypes,typeOptions,multiplier,battleHint,huntLead,suggestedLead,swapLeads,setOrder} from './matchups.js'
import {badge,nameOf} from './ui.js'
import {btn,esc,artFace,ico,weatherIcon} from './icons.js'

const name=m=>m.nickname||species[m.id].name
// Type ranks pick the move first. Explain a separate defensive ability
// only when it changes this hit. Fixed damage skips that step in combat.
function defenseNote(move,mult,target){
 if(!mult||fixedDamage(move))return ''
 const factor=dampens(target,move,mult)
 if(factor===1)return ''
 const amount=Math.round(Math.abs(1-factor)*100)
 const change=factor===.5?' halves damage':(factor<1?' cuts damage by ':' adds ')+amount+'%'+(factor>1?' damage':'')
 return target.passive+change+(target.passive==='Multiscale'?' at full HP':'')
}
function cell(hit,owner,target,back=false){
 if(!hit){
  const text=owner.moves.includes('Transform')?'Transform':'No attack'
  return {text,html:'<span class="match-hit"><small>'+text+'</small></span>'}
 }
 const {mult,move}=hit
 const color=mult===1?'neutral':(mult>1)!==back?'advantage':'caution'
 const note=defenseNote(move,mult,target)
 const type=mult===0?'No effect':mult===1?'Neutral type matchup':mult>1?'Super effective':'Resisted'
 const hint=[move.name,move.type,move.category,type,note].filter(Boolean).join(' · ')
 const text=move.name+' '+multiplier(mult)+(note?' by type · '+note:'')
 const main=badge(move.type,true)+'<span>'+esc(move.name)+'</span><strong>'+multiplier(mult)+'</strong>'
 const body=note?'<span class="match-attack">'+main+'</span><small class="match-defense">'+esc(note)+'</small>':main
 return {text,html:'<span class="match-hit '+color+'" title="'+esc(hint)+'">'+body+'</span>'}
}
export function weakLead(c,b){
 if(!b.fieldLimit||b.wild)return
 const risk=sharedWeakness(c,opponents(b),b.fieldLimit,b.weather)
 if(!risk)return
 const {foe,index,move,reply}=risk
 const start=Math.min(b.fieldLimit,c.order.filter(i=>c.box[i].condition!==0).length)===2?'Both leads':'All three leads'
 const tip=start+' are weak to '+nameOf(foe)+'’s '+move.type+' attacks.'
 const answer=reply?nameOf(reply.m)+'’s '+esc(reply.move.name)+' is super effective against '+nameOf(foe)+'.':''
 return {index,face:reply?.m||foe,body:tip+(answer?' '+answer:'')}
}
export function leadWarning(c,ctx,difficulty){
 const q=contract(c,ctx)
 if(!q||c.order.length<2)return ''
 if(q.wild){
  if(!ctx.expedition||!q.trail)return ''
  const b=encounter(c,ctx,difficulty)
  const tip=huntLead(c,{order:c.order,trail:q.trail,other:opponents(b),limit:b.fieldLimit})
  if(!tip)return ''
  return btn('matchups:'+tip.index,artFace(tip.m,42)+'<span><strong>Review leads for this hunt</strong>'+
   huntComparison(tip)+'</span>'+ico('ChevronRight',16),'weak-lead hunt-lead')
 }
 const risk=weakLead(c,encounter(c,ctx,difficulty))
 if(!risk)return ''
 return btn('matchups:'+risk.index,artFace(risk.face,42)+'<span><strong>Shared weakness</strong>'+risk.body+'</span>'+ico('ChevronRight',16),'weak-lead','Check type matchups')
}
// Offer a counter the player can actually teach or find at this point.
export const gymAdvice=(...args)=>gymGuide(...args).text
export function gymGuide(c,leader,weather='Sun',mentioned){
 if(![2,6].includes(leader))return {text:''}
 const fire=leader===6
 const options=c.order.map(i=>c.box[i]).filter(m=>m.condition!==0)
 const move=gymFocus(leader,options)?.name
 if(!move){
  const trail=gymTrail(c,leader)
  return {text:'Ground types are immune to Electric moves.'+(trail?' Look for Diglett in Diglett’s Cave.':''),trail}
 }
 const knows=options.find(m=>m.moves.includes(move))
 const learner=knows||options.find(m=>getLearn(m).includes(move))
 if(!learner){
  const rain=rainPartner(c)
  if(rain){
   const who=nameOf(rain.m)+(rain.pc?' in your PC':'')
   if(rain.ready)return {text:who+' can use Rain Dance. Bring it along to weaken Fire and boost Water.'}
   const help=rain.m.condition===0?'Heal '+who+' at the Center. ':rain.pc?'Bring '+who+' into your party. ':''
   if(rain.m.level<rainLevel)return {text:help+nameOf(rain.m)+' learns Rain Dance at Lv. '+rainLevel+'. A healthy reserve earns EXP from wild wins.'}
   return {text:help+'Use the Move Reminder for Rain Dance. Rain weakens Fire and boosts Water.'}
  }
  const trail=gymTrail(c,leader)
  const start=weather==='Sandstorm'?'Sandstorm limits range. ':'Sun powers up Fire. '
  return {text:start+(trail?'Track Psyduck in Cerulean City. It can learn Rain Dance to weaken Fire and boost Water.':'Rain Dance weakens Fire and boosts Water.'),trail}
 }
 const named=knows&&mentioned?.m===learner&&mentioned.move.name===move
 const how=named?'':knows?nameOf(learner)+' has '+move+'. ':'In Type matchups, use the free Move Reminder to teach '+nameOf(learner)+' '+move+'. '
 if(move==='Mud Shot')return {text:how+'Lower an Electric foe’s Speed. Base range is three tiles.'}
 return {text:how+(fire?'Rain weakens Fire and boosts Water.':'Hit several targets to lower their Speed. Keep allies clear.')}
}
// A real loss can leave the strongest answer in the party unprotected.
// Restrict the shortcut to the rival at Victory Road and gear already in the Bag.
export function rematchGear(c,b){
 if(b?.mode!=='Story'||b.place!=='victory'||b.id!==catalogByKey.summit.map||
    b.objective!=='duel'||b.end!=='loss'||!b.reward)return
 const foes=opponents(b)
 const {best}=battleHint(c,foes,b.fieldLimit)
 if(!best||fixedDamage(best.move)||weakLead(c,b)||partyCounter(c,b,foes,best))return
 const {m,index,move,hit}=best
 const path=species[m.id].evolutions.findIndex(e=>e[1]==='Level')
 const next=path>=0?evolutionPlan(m,species[m.id].evolutions[path],c):null
 // Show the real turn-order trade-off. Never spend a stone or change a slot.
 const speed=derive(m).speed,later=next&&derive(next).speed
 const growth=later>speed?{path,id:next.id,name:species[next.id].name,speed,later}:null
 const candidates=m.held?[]:['Eviolite','Expert Belt',move.category==='Special'?'Wise Glasses':'Muscle Band']
 const options=[]
 for(const key of candidates){
  const plan=itemPlan(c,index,key,'give')
  if(!plan?.summary||inactiveGear(m,key))continue
  const summary=key==='Eviolite'?plan.summary+' while '+name(m)+' can still evolve.':plan.summary
  options.push({key,summary})
  if(options.length===2)break
 }
 if(!options.length&&!growth)return
 const targets=hit.slice(0,2).map(nameOf).join(' and ')
 return {m,index,options,growth,tip:nameOf(m)+'’s '+esc(move.name)+' is super effective against '+targets+'.'}
}
export function retryGearAction(app,cmd,index,key){
 const {c,ctx,b}=app
 const preview=cmd==='retryGear'
 if(app.home||ctx?.replay||app.page!==(preview?'result':'retryGear')||!b?.reward||contract(c,ctx)?.key!=='summit')return
 const plan=rematchGear(c,b)
 if(!plan)return
 const {options,m,growth}=plan
 if(preview){
  const rows=options.map(({key,summary})=>btn('giveRetryGear:'+plan.index+':'+key,ico('Package',19)+
   '<div><b>Give '+esc(key)+'</b><small>'+esc(summary)+'</small></div>','recipient')).join('')
  const evolve=growth?btn('retryEvolve:'+plan.index+':'+growth.id,artFace(growth.id,40)+
   '<div><b>Preview '+growth.name+' in Party</b><small>Speed '+growth.speed+' → '+growth.later+
   ' · Act sooner and keep your moves.</small></div>','recipient'):''
  const text='<p class="match-help">'+plan.tip+(rows?' Giving an item returns you to the map.':'')+'</p>'
  app.dialog('retryGear',(growth?'Options for ':'Gear for ')+name(m),'<div class="recipients">'+text+evolve+rows+'</div>',
   {back:'result',label:'Victory Road · Before the rematch',width:520,foot:btn('result','Cancel','secondary')})
  app.modal.querySelector('.foot [data-act="result"]')?.focus({preventScroll:true})
  return
 }
 if(index!==plan.index)return
 if(cmd==='retryEvolve'&&growth&&key===String(growth.id)){
  app.world()
  app.showTeam()
  app.profile(index,'gear')
  app.previewEvolution(index,growth.path,'profile:gear')
  return
 }
 if(cmd!=='giveRetryGear'||!options.some(o=>o.key===key)||!applyItemPlan(c,index,key,'give'))return
 app.world()
 app.toast(name(m)+' is holding '+key+'.')
}
// A single Ground move can cover the opposing lineup while several of
// our own partners still take double damage. Check for an actual change
// of type within this party before repeating the same attack advice.
export function surgeEvolution(c,b){
 if(!b?.gym||b.mode!=='Story'||b.place!=='vermilion'||b.end!=='loss'||!b.reward||gymCourt(b)!==2||c.league)return
 const foes=opponents(b)
 const party=c.order.map(i=>c.box[i]).filter(m=>m.condition!==0)
 if(party.some(m=>species[m.id].types.includes('Ground')))return
 const exposed=party.filter(m=>foes.some(v=>typeOptions(v,m).some(h=>h.move.type==='Electric'&&h.mult>1)))
 if(exposed.length<2)return
 for(const index of c.order){
  const m=c.box[index],s=species[m.id]
  if(m.condition===0)continue
  const path=s.evolutions.findIndex(([id,method])=>method==='Item'&&species[id].types.includes('Ground'))
  if(path<0)continue
  const e=s.evolutions[path],stone=e[2],held=m.held===stone
  const buy=!held&&!c.bag[stone]
  if(buy&&(!whereabouts(c).center||!capacity(c,stone,true)))continue
  const next=evolutionPlan(m,e,buy?{...c,bag:{...c.bag,[stone]:1}}:c)
  if(!next)continue
  const learn=getLearn(next)
  const move=['Earthquake','Mud Shot','Bulldoze'].find(k=>learn.includes(k)&&foes.some(v=>
   typeOptions({...next,moves:[k]},v).some(hit=>hit.mult>1)))
  const cost=buy?price(c,stone):0
  const source=buy?'from the Poké Mart ('+cost+' ₽)':held?'it’s holding':'in your Bag'
  const text='You can evolve '+nameOf(m)+' with the '+esc(stone)+' '+source+'. '+species[next.id].name+
   ' is immune to Electric attacks.'+(move?(next.moves.includes(move)?' Use ':' Teach it ')+move+
    (next.moves.includes(move)?'.':' in Party → Moves.')+(move==='Earthquake'||move==='Bulldoze'?' Keep allies clear.':''):'')
  return {m,index,path,stone,buy,cost,move,text}
 }
}
export function surgeAction(app){
 const {b,c,ctx}=app
 if(app.home||!ctx||ctx.replay||app.page!=='result'||contract(c,ctx)?.key!=='gym2')return
 const plan=surgeEvolution(c,b)
 if(!plan||counterOption(c,b))return
 app.world()
 if(plan.buy){app.inventory('Stones',true);return}
 app.showTeam()
 app.profile(plan.index,'gear')
 app.previewEvolution(plan.index,plan.path,'profile:gear')
}
export function counterButton(option){
 if(!option)return ''
 const scout=option.m?'PC · '+nameOf(option.m):'Pokédex · '+option.name
 return btn('findCounter',ico(option.m?'Users':'BookMarked',16)+scout,'mini')
}
function partyTip(face,title,text,option,action='',stone=''){
 const range=option?.place&&fixedRange(landmarks[option.place])
 if(range)text+=' That habitat has Lv. '+range.join('–')+' Pokémon. A healthy reserve earns EXP from wild wins.'
 const buttons=btn('regroup',ico('ArrowLeftRight',16)+'Review party','mini')+
  counterButton(option)+
  (action?btn('retryGear',ico('Package',16)+action,'mini'):'')+
  (stone?btn('retryStone',ico('Gem',16)+stone,'mini'):'')
 return `<aside class="retry-party">${artFace(face,54)}<div><strong>${title}</strong><p>${text}</p></div>
 <div class="retry-actions">${buttons}</div></aside>`
}
export function legendaryTip(c,foe,weather){
 const [tip]=teamTips(c,[foe],weather)
 if(!tip)return
 return {m:tip.m,text:nameOf(tip.m)+' can remember '+esc(tip.move.name)+' for free. It’s super effective against '+nameOf(foe)+'.'}
}
export function rematchTip(c,b){
 if(b.mode==='Legendary'){
  const boss=opponents(b).find(u=>u.boss)
  const tip=boss&&legendaryTip(c,boss,b.weather)
  if(tip)return partyTip(tip.m,'Before you challenge '+nameOf(boss)+' again',tip.text+' Open Type matchups → Move reminder before the battle.')
 }
 if(b.mode==='Expedition'){
  const tip=b.captured.length?'With the next group, pause Auto after a catch. Use Run on your turn to keep your catches. It costs one hour and grants no EXP.':
   'The trail has changed. Pick one target and take down the others first. '+(c.order.filter(i=>c.box[i].condition!==0).length>b.fieldLimit?'Keep a healthy partner in reserve.':'Heal before throwing if your partner is low on HP.')
  return partyTip(c.box[c.order[0]],'Your next expedition',tip)
 }
 if(b.mode==='League'){
  const other=b.units?opponents(b):[]
  const option=partyCounter(c,b,other)
  if(option){
   const {m,id,move,hits}=option
   const targets=hits.filter(h=>h.move===move).map(h=>nameOf(h.foe)).slice(0,3)
   const names=list(targets)
   const from=m?nameOf(m)+' in your PC knows ':option.name+' ('+esc(option.where)+') can learn '
   const next=hits.find(h=>h.move!==move)
   const second=next?' '+esc(next.move)+' is strong against '+nameOf(next.foe)+'.':''
   const tip=from+esc(move)+'. It’s super effective against '+names+'.'+second+' Restart at Lorelei.'
   return partyTip(m||id,'Before your next run',tip,option)
  }
  const [tip]=teamTips(c,other,b.weather)
  const idea=tip?nameOf(tip.m)+' can remember '+esc(tip.move.name)+' for '+nameOf(tip.hits[0])+'.':
   'Save some Revives and Full Restores for the last two matches.'
  return partyTip(tip?.m||c.box[c.order[0]],'Before your next run',idea+' Review this matchup now, then restart at Lorelei.')
 }
 const foes=opponents(b),{best,ready}=battleHint(c,foes,b.fieldLimit)
 const tip=best?nameOf(best.m)+'’s '+esc(best.move.name)+' is super effective against '+(best.hit.length===1?nameOf(best.hit[0]):best.hit.length===foes.length?'every opponent':best.hit.length+' opponents')+'.':''
 const evolution=ready!=null?nameOf(c.box[ready])+' can evolve in Party.':''
 const risk=weakLead(c,b)
 const rule={
  sneak:'Switch before moving to avoid an alarm. Taking a sentry out of action also breaks sight.',
  capture:'Lower the wild Pokémon’s HP. Sleep, paralysis or a Speed drop can improve your catch chance.',
  guard:'Keep a Pokémon beside the beacon to halve the damage it takes.',
  escort:'Stay beside the Pokémon you’re escorting, or use Ferry to carry it forward.',
  block:'Block the blue gate with a partner. Push opponents away before they reach it.',
  control:'Stand on or beside the banner at round end. Clear opponents from the marked tiles.',
  escape:'Flying Pokémon can cross gaps as the edges fall away.'
 }[b.objective]
 const gym=gymCourt(b)
 const guide=gymGuide(c,gym,b.weather,!rule&&!risk?best:null)
 const strategy=guide.text||b.place==='victory'&&b.objective==='duel'&&'Open Type matchups to review an attacking plan for the League.'
 const advice=[rule,risk?.body,strategy||evolution].filter(Boolean)
 if(gym===6&&c.order.some(i=>c.box[i].condition!==0&&c.box[i].moves.includes('Rain Dance'))){
  const setter=foes.find(v=>v.moves.includes('Sunny Day'))
  if(setter)advice.push(nameOf(setter)+'’s Sunny Day can replace your rain. At half HP or less, land a strong hit while you can.')
 }
 if(!rule&&!risk){
  advice.unshift(tip||'Check your best moves against the opposing team.')
  // Only suggest an item the trainer can give without replacing gear.
  if(b.gym&&!evolution&&best&&!best.m.held){
   const owned=c.bag['Sitrus Berry']>0
   if(owned||c.coins>=price(c,'Sitrus Berry')){
    const source=owned?'your Bag':'the Poké Mart'
    advice.push('Give '+nameOf(best.m)+' a Sitrus Berry from '+source+'. It restores ¼ of max HP at half health or lower.')
   }
  }
 }
 const option=partyCounter(c,b,foes,best)
 if(option?.hits){
  const {m,id,move,hits}=option
  const target=nameOf(hits[0].foe)
  const tip=m?'Add '+nameOf(m)+' from your PC. '+esc(move)+' is super effective against '+target+'.':
   'Track '+option.name+(option.where.startsWith('Route ')?' on ':' in ')+esc(option.where)+
   '. It can learn '+esc(move)+' to hit '+target+' for extra damage.'
  return partyTip(m||id,'Add a partner · '+c.order.length+' vs '+foes.length,tip,option)
 }
 if(option?.sand){
  const {id,m,move,solar}=option
  const reason=solar?'Solar Beam needs a turn to charge in sand. ':'Sand boosts Ground and Rock attacks. '
  const source=m?'Bring '+nameOf(m)+' from your PC. ':'Track '+option.name+' in '+esc(option.where)+'. '
  const attack=m?esc(move):'It can learn '+esc(move)+'. That move'
  return partyTip(m||id,'Beat the sandstorm',reason+source+attack+' hits each lead for extra damage without charging.',option)
 }
 if(option?.reserve){
  const {m,id,move,reserve}=option
  const source=m?nameOf(m)+' in your PC knows '+esc(move)+'.':option.name+
   (option.where.startsWith('Route ')?' on ':' in ')+esc(option.where)+' can learn '+esc(move)+'.'
  const tip=nameOf(reserve)+' starts in reserve. '+source+' That move hits '+nameOf(reserve)+' for 4× type damage.'
  return partyTip(m||id,'Plan for the switch',tip,option)
 }
 if(option?.foe){
  const enemy=nameOf(option.foe)
  const partner=option.m?nameOf(option.m):option.name
  const source=option.m?partner+' in your PC knows '+esc(option.move)+'.':
   partner+(option.where.startsWith('Route ')?' on ':' in ')+esc(option.where)+' can learn '+esc(option.move)+'.'
  const tip=enemy+' can hit '+option.exposed+' of your '+c.order.length+' partners for extra damage. '+source+
   ' Keep it in reserve for '+enemy+'.'
  return partyTip(option.m||option.id,'Watch the rival’s reserves',tip,option)
 }
 if(option){
  const warn=option.risk?nameOf(best.m)+' is weak to '+option.risk+' attacks. ':''
  if(option.id===54&&gym===6){
   const owned=rainPartner(c)
   if(owned)return partyTip(owned.m,'Change the weather',strategy)
   const tip=warn+'Track Psyduck in Cerulean City. At Lv. '+rainLevel+', Rain Dance weakens Fire and boosts Water Gun. Win or Run to keep your catch.'
   return partyTip(option.id,'Change the weather',tip,option)
  }
  if(option.id===50&&gym===2){
   const tip=warn+'Diglett is immune to Electric moves. Track it in Diglett’s Cave, then win or Run to keep your catch.'
   return partyTip(option.id,'A safer lead',tip,option)
  }
  const tip=option.m?nameOf(option.m)+' in your PC knows '+esc(option.move)+'. Their leads have no super effective moves against it.':
   'Look for '+option.name+(option.where.startsWith('Route ')?' on ':' in ')+esc(option.where)+'. It can learn '+esc(option.move)+'.'
  return partyTip(option.m||option.id,'Another option',warn+tip,option)
 }
 const growth=surgeEvolution(c,b)
 if(growth)return partyTip(growth.m,'Try a Ground type',growth.text,null,'',growth.buy?'Shop · '+esc(growth.stone):'Preview evolution')
 const gear=rematchGear(c,b)
 if(gear?.growth)return partyTip(gear.m,'Before the rematch',gear.tip+' Evolving into '+gear.growth.name+
  ' raises Speed from '+gear.growth.speed+' to '+gear.growth.later+'.',null,gear.options.length?'Compare options':'Review evolution')
 if(gear)return partyTip(gear.m,'Before the rematch',gear.tip+' Try a held item from your Bag.',null,
  gear.options.length===2?'Compare gear':'Review gear')
 const face=risk?.face||(!rule&&best?.m)||c.box[ready]||c.box[c.order[0]]
 return partyTip(face,'Before the rematch',advice.join(' '),guide.trail)
}
function huntComparison(tip){
 const {m,replaced,hp,was,danger}=tip
 return nameOf(m)+' has '+hp+' HP. '+nameOf(replaced)+' has '+was+'.'+
  (danger?' Watch for '+nameOf(danger.foe)+'’s '+esc(danger.move.name)+'.':' Keep the lower-level partner in reserve while you throw.')
}
function leadTip(c,d){
 const tip=suggestedLead(c,d)
 if(!tip)return ''
 if(tip.hunt)return btn('stageLead',artFace(tip.m,40)+'<span><b>Start '+nameOf(tip.m)+' in place of '+nameOf(tip.replaced)+'</b><small>'+
  huntComparison(tip)+'</small></span>'+ico('ArrowLeftRight',17),'reminder-link match-suggestion')
 const {m,move,replaced}=tip
 return btn('stageLead',artFace(m,40)+'<span><b>Start '+nameOf(m)+' in place of '+nameOf(replaced)+'</b><small>'+
  esc(move.name)+' · '+moveTargets(tip,d,'lead')+'</small></span>'+ico('ArrowLeftRight',17),'reminder-link match-suggestion')
}
function comparison(c,d){
 const {order,focus,other,selected,limit,weather}=d
 const current=other[focus]
 const faces=other.map((v,i)=>btn('compareFoe:'+i,artFace(v.id,39),i===focus?'chosen':'',name(v)+' · Lv. '+v.level,'aria-pressed="'+(i===focus)+'"')).join('')
 const fit=order.filter(i=>c.box[i].condition!==0),starts=fit.slice(0,limit)
 const intro='Select two Pokémon to swap positions. '+(fit.length===order.length?'The first '+starts.length+' start.':'Fainted Pokémon sit out.')
 const prompt=selected==null?intro:'Swap '+nameOf(c.box[order[selected]])+' with another Pokémon. Select it again to cancel.'
 const rows=order.map((ix,j)=>{
  const m=d.draft?.get(ix)||c.box[ix],rank=starts.indexOf(ix),start=rank>=0,stats=derive(m)
  const {out,back}=compareTypes(m,current)
  const state=start?'Lead '+(rank+1):m.condition===0?'Fainted':'Reserve'
  const hp=health(m,stats.max)
  const ours=cell(out,m,current),theirs=cell(back,current,{passive:species[m.id].passive,hp,max:stats.max},true)
  const description=state+' · '+name(m)+' · '+ours.text+' · Facing '+theirs.text
  return btn('orderPick:'+j,`<span class="match-partner">${artFace(m,47)}<span>
   <b>${nameOf(m)}</b><small>Lv. ${m.level} <span>${hp}/${stats.max} HP</span></small></span></span>
   ${ours.html}${theirs.html}<span class="match-place">${selected===j?ico('ArrowLeftRight',17):state}</span>`,
   'match-row'+(start?' leading':'')+(selected===j?' picked':''),description,'aria-pressed="'+(selected===j)+'"')
 }).join('')
 const types=current.types.map(t=>badge(t)).join('')
 const copy=[current,...order.map(i=>d.draft?.get(i)||c.box[i])].some(m=>m.moves.includes('Transform'))
 return `<div class="match-opponent"><div><b>${nameOf(current)} · Lv. ${current.level}</b><div>${types}</div></div>
 <nav aria-label="Compare against">${faces}</nav></div>
  <div class="enemy-moves" aria-label="Opponent’s moves">${current.moves.map(k=>'<span>'+badge(moves[k].type,true)+esc(k)+'</span>').join('')}</div>
 ${weather==='Clear'?'':'<div class="match-weather">'+ico(weatherIcon[weather],16)+'<b>'+esc(weather)+'</b> '+esc(weatherRules[weather])+'</div>'}
 ${reminderLink(c,d)}
 ${indigoLink(c,d)}
 ${leadTip(c,d)}
 <div class="match-instructions" role="status">${ico('ArrowLeftRight',17)}<span>${prompt}</span></div>
 <div class="match-head"><span>Your party</span><span>Your attack</span><span>Their attack</span><span>Starts</span></div>
 <div class="match-rows">${rows}</div>
 <p class="match-help">Choose an opponent above. The table shows each side’s highest type multiplier among its equipped moves. Abilities, power, stats, weather and position affect final damage.${copy?' Transform copies an ally or opponent. Its attacks depend on the form you choose.':''}</p>`
}
function render(app,focus){
 const d=app.lineupPreview,c=d.team||app.c,back=d.league||d.entry?'leagueDesk':d.team?'returnRun':'returnBrief'
 const top=app.page==='matchups'?app.modal.querySelector('.dialog-body')?.scrollTop:d.top||0
 const changed=d.draft?.size||d.order.some((i,n)=>c.order[n]!==i)
 app.dialog('matchups','Type matchups',comparison(c,d),{
  cls:'match-dialog',label:d.title,back,width:812,
  foot:(changed?btn(back,'Cancel','secondary'):'')+btn('orderSave',d.draft?.size?'Save party':changed?'Save order':'Done','gold')
 })
 app.modal.querySelector('.dialog-body').scrollTop=top||0
 if(focus)app.modal.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true})
}
export function matchupAction(app,cmd,n){
 if(cmd==='matchups'&&app.page==='run'&&app.run){
  const run=app.run,box=run.squad.filter(m=>m.condition!==0)
  if(!box.length)return false
  const q=stageFor(run),b=runBattle(run)
  const team={box,order:box.map((_,i)=>i)}
  app.lineupPreview={title:q.title,other:opponents(b),weather:b.weather,limit:b.fieldLimit,order:team.order.slice(),focus:0,selected:null,team,run}
  render(app)
  return true
 }
 if(cmd==='studyLeague'&&app.home&&app.page==='leagueDesk'&&Number.isInteger(n)&&n>=0&&n<5){
  // Look at the published lineups before the team is locked. Create only
  // a detached preview so cancellation can never start or advance a run.
  const entry={...app.c}
  if(!enterLeague(entry))return false
  entry.league.n=n
  const b=encounter(entry,leagueContext(entry),app.settings.difficulty),other=opponents(b)
  app.lineupPreview={title:b.label,other,targets:other,weather:b.weather,limit:b.fieldLimit,
   order:app.c.order.slice(),focus:0,selected:null,draft:new Map(),entry:true}
  render(app)
  return true
 }
 if(cmd==='matchups'&&app.home&&app.page==='leagueDesk'&&app.c.league){
  const league=app.c.league,ctx=leagueContext(app.c)
  const b=encounter(app.c,ctx,app.settings.difficulty)
  const box=league.squad,order=box.flatMap((m,i)=>m.condition!==0?[i]:[])
  const team={box,order}
  app.lineupPreview={title:b.label,other:opponents(b),weather:b.weather,limit:b.fieldLimit,order:order.slice(),focus:0,
   selected:null,team,league,round:league.n,draft:new Map()}
  render(app)
  return true
 }
 if(cmd==='matchups'&&app.page==='brief'&&app.home&&app.preview&&!app.c.league){
  const q=contract(app.c,app.preview)
  if(!q)return false
  const b=encounter(app.c,app.preview,app.settings.difficulty)
  const other=opponents(b)
  if(!other.length)return false
  const targets=b.objective==='capture'?other.filter(v=>v.uid===b.mark):other
  app.lineupPreview={title:q.title,trail:app.preview.expedition&&q.trail,summit:q.key==='summit',gymId:gymLesson(q),other,targets,weather:b.weather,limit:b.fieldLimit,order:app.c.order.slice(),focus:Number.isInteger(n)&&other[n]?n:0,selected:null,draft:new Map()}
  render(app)
  return true
 }
 if(remindAction(app,app.lineupPreview,cmd,n,render))return true
 if(app.page!=='matchups'||!app.lineupPreview)return false
 const d=app.lineupPreview
 switch(cmd){
  case 'compareFoe':if(Number.isInteger(n)&&d.other[n])d.focus=n;break
  case 'stageLead':{
   const tip=suggestedLead(d.team||app.c,d)
   if(!tip)return false
   d.order=swapLeads(d.order,tip.from,tip.slot)
   d.selected=null
   render(app,'orderPick:'+tip.from)
   return true
  }
  case 'orderPick':if(Number.isInteger(n)&&d.order[n]!=null){
   if(d.selected==null)d.selected=n
   else{d.order=swapLeads(d.order,d.selected,n);d.selected=null}
  }break
  case 'orderSave':
   if(d.league){
    if(app.c.league!==d.league||d.round!==d.league.n||!leagueFormation(app.c,d.order))return false
    app.save()
    app.leagueDesk()
   }else if(d.team){
    if(app.run!==d.run||!setOrder(d.team,d.order))return false
    // Reorder only the partners who can fight. Preserve fainted slots,
    // rental records, and the campaign's independent party order.
    let pos=0
    app.run.squad=app.run.squad.map(m=>m.condition===0?m:d.team.box[d.order[pos++]])
    app.swapping=null
    if(app.run.n||app.drafting)app.save()
    app.roundScreen()
   }else if(app.home&&!app.c.league&&(d.entry||app.preview)){
    if(!applyLineup(app.c,d))return false
    app.save()
    if(d.entry)app.leagueDesk()
    else app.brief(app.preview)
   }
   return true
  default:return false
 }
 render(app,cmd+':'+n)
 return true
}

export function switchTypes(foes,partner,quick=false){
 if(!foes.length)return ''
 const rows=foes.map(v=>({v,...compareTypes(partner,v,true)}))
 if(quick){
  const groups=['out','back'].map(k=>{
   const strong=rows.filter(r=>r[k]?.mult>1)
   if(!strong.length)return ''
   return '<span class="'+k+'">'+(k==='out'?'Strong vs':'Weak to')+strong.map(({v})=>'<span title="'+esc(name(v))+'">'+artFace(v,23)+'</span>').join('')+'</span>'
  }).join('')
  return groups?'<div class="switch-edges">'+groups+'</div>':''
 }
 return `<div class="switch-match"><div class="between"><b>Type matchups</b><small>With moves ready now</small></div>
 <div class="match-head"><span>Opponent</span><span>Your attack</span><span>Their attack</span></div>
 ${rows.map(({v,out,back})=>`<div class="match-row">
 <span class="match-partner">${artFace(v,32)}<span><b>${esc(v.name)}</b><small>${v.types.join(' / ')}</small></span></span>
 ${cell(out,partner,v).html}${cell(back,v,partner,true).html}</div>`).join('')}
 </div>`
}

