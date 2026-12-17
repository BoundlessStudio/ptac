import {launchStats,actions,active,affordable,area,affected,beaconGuard,beaconHit,validTarget} from './combat.js'
import {steppingFields} from './positions.js'
import {barrierUp,layerHP,coreMax,barriers} from './barriers.js'
import {color} from './rules.js'
import {artFace,btn,esc,ico,cost,weatherIcon} from './icons.js'
import {badge,nameOf} from './ui.js'

// Pick an actual legal focus, including the landing next to the beacon for
// Dig and an adjacent spot for a ring. The ordinary aim screen always has
// the final word on collateral damage, walking, charge and confirmation.
function findAim(b,m,fields){
 let best
 for(const {field:f,actor:a,path,i,route} of fields){
  const goal=f.tiles[f.goal]
  const splash=m.shape!=='single'||m.type==='Electric'
  const targets=!m.r?[f.tiles[i]]:splash?[goal,...f.tiles.filter(t=>t!==goal)]:[goal]
  for(const t of targets){
   if(!validTarget(f,a,m,t)||!area(f,a,m,t).includes(goal))continue
   const allies=affected(f,a,m,t).filter(v=>!v.side).length
   const rank=allies*500+Math.max(0,-(route?.change||0))*10+(route?.danger?20:0)+path.length+(t!==goal?.25:0)
   if(!best||rank<best.rank)best={i,aim:t.i,walk:i!==active(b).i,rank}
   if(rank===0)return best
  }
 }
 return best
}
export function fortMoves(b){
 const u=active(b)
 const fields=u.moved?[{field:b,actor:u,i:u.i,path:[]}]:steppingFields(b,u)
 return actions(u,b).map(m=>{
  const hit=beaconHit(b,launchStats(u,m),m)
  const blocked=m.p<=0?'Status move':!affordable(u,m)?'Not enough EP':''
  const aim=blocked?null:findAim(b,m,fields)
  return {m,hit,aim,reason:blocked||(!aim?'Out of reach':'')}
 })
}
function gauges(b){
 const cover=beaconGuard(b)
 const up=barrierUp(b),{weak,after}=barriers[b.barrier]
 const cap=coreMax(b),outer=b.goalMax-cap,hp=up?layerHP(b):0
 const bar=(label,value,max,tint)=>`<div class="fort-hp" style="--t:${tint}"><span>${label}</span>
  <b>${value} / ${max} HP</b><div><i style="width:${100*value/max}%"></i></div></div>`
 return `<div class="fort-gauges">
  ${bar(b.barrier+' barrier',hp,outer,color(b.barrier))}
  ${bar('Beacon',up?cap:b.goalHP,cap,'#ff8e72')}</div>
  ${up?`<div class="fort-weak"><b>Weak to</b> ${weak.map(t=>badge(t)).join('')}</div>`:''}
  <div class="fort-sky">${ico(weatherIcon[up?after:b.weather],19)}
   ${up?'Breaking the barrier brings '+after+' weather. Extra damage stops at the barrier.':cover?esc(cover.name)+' guards the beacon for half damage. Push the defender away or knock it out.':'The beacon has no type. Finish it before a defender moves alongside it to halve the damage.'}</div>`
}
function row({m,hit,aim,reason},i,weather){
 const match=hit.type>1?'Super effective ×2':hit.type<1?'Resisted ×0.5':'Neutral'
 const cue=reason||(aim.walk?'Move first':'Aim now')
 const tip=m.p>0?match+(hit.sky!==1?' · '+weather+' ×'+hit.sky:''):'No damage'
 const label=hit.power?(hit.breaks?'Break · ':'−')+hit.power+' HP':'—'
 return btn('fortAim:'+i,`<span class="fort-move">
  <strong>${badge(m.type,true)} ${esc(m.name)} ${cost(m.c)}</strong>
  <small>${m.type} · ${m.category}${hit.same&&m.p>0?' · Same type':''}${m.delay?' · '+m.delay+' ticks':m.recharge?' · Skip next turn':''}</small>
  <small>${tip}</small></span>
  <span class="fort-hit"><b>${label}</b><small>${cue}${aim?ico('ChevronRight',13):''}</small></span>`,
  'fort-option '+(hit.type>1?'strong':hit.type<1?'weak':''),m.name+' · '+tip+' · '+label+' · '+cue,aim?'':'disabled')
}
export function showFort(app){
 const b=app.b,u=active(b)
 if(!b.barrier||!b.goalHP||!app.player()||app.page||app.positions||!['move','skills'].includes(app.mode))return
 app.auto=false;clearTimeout(app.autoTimer)
 const moves=fortMoves(b),up=barrierUp(b)
 app.dialog('fort',up?'Break the barrier':'Destroy the beacon',`<div class="fort-review">
  ${gauges(b)}
  <h3>${artFace(u,36)} ${nameOf(u)} <small>${u.energy} / ${u.cap} EP</small></h3>
  <div class="fort-options">${moves.map((m,i)=>row(m,i,b.weather)).join('')}</div>
  <p>${moves.some(x=>x.aim)?'Choose a move to preview its target and check nearby Pokémon.':'Move closer, recover EP or switch to a partner with a damaging move.'}</p></div>`,
  {width:615,label:'Siege · '+(up?'1':'2')+' of 2',foot:btn('close','Back to battle','secondary')})
}
export function aimAtFort(app,i){
 const b=app.b
 if(app.page!=='fort'||!app.player()||!b.barrier||!b.goalHP||!Number.isInteger(i))return
 const pick=fortMoves(b)[i]
 if(!pick?.aim)return
 const {m,aim}=pick
 app.close();app.back='skills';app.select('aim',m)
 if(aim.walk){
  if(app.compare(b.tiles[aim.aim],true)){
   app.compareTarget(null,aim.aim)
   app.selectPosition(aim.i)
  }
 }else{
  app.kbd=app.target=aim.aim
  app.redraw()
 }
}

