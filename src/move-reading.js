import {active,actions,alive,unit,affordable,tooLate,validTarget,where} from './combat.js'
import {conditionName,statGroups,statWords,statSummary} from './battle-stats.js'
import {dist} from './boards.js'
import {compareOpponent} from './opponent.js'
import {artFace,esc,btn,ico} from './icons.js'

// A move like Dig aims at an empty square but strikes its neighbors.
export const supportArea=m=>['ally','wild','fallen','pokemon','field'].includes(m.target)||m.target==='empty'&&!m.p||m.effect==='weather'

export function catchEstimate(row){
 const odds=row.afterCatch.chance+'%'
 return row.withoutFlinch==null?odds:row.withoutFlinch+'% without flinch · '+odds+' while flinched'
}

export function typeReading(m,mult,hit){
 if(m.item||supportArea(m))return ''
 if(hit?.blockedBy==='Alert')return 'Alert'
 if(hit?.immune&&!hit.stopped||mult===0)return 'Immune'
 if(m.p<=0||mult==null)return ''
 return mult>1?'Super effective ×'+mult:mult<1?'Resisted ×'+mult:'Neutral'
}
// A catch objective needs its target alive. Encourage controlled damage
// here and in the opponent sheet, even if there is a higher damage option.
export const strongest=entries=>entries.filter(e=>e.m.p>0&&e.hit?.delta<0&&!e.risk&&!e.blocked&&
  (!e.catchTarget||e.m.name==='False Swipe'))
 .sort((a,b)=>a.hit.delta-b.hit.delta||Number(!!a.m.recharge)-Number(!!b.m.recharge)||a.m.delay-b.m.delay||a.m.c-b.m.c)[0]

export const recommendation=(rows,best)=>best.catchTarget?'For catching':rows.some(e=>e.risk&&e.hit?.delta<best.hit.delta)?'Best safe hit':'Most damage'

// Choose a single named opponent for all four rows. A player can always
// change the comparison, including to a foe that would require a walk.
export function readMoves(b,uid,includeWalk=true){
 const u=active(b)
 if(!u||b.end||b.lesson!=null||u.npc)return
 const rivals=alive(b).filter(v=>v.side!==u.side)
 if(!rivals.length)return
 const canHit=actions(u,b).filter(m=>m.p>0&&affordable(u,m)&&!tooLate(b,m))
 const src=where(b,u)
 const ordered=rivals.slice().sort((a,c)=>dist(where(b,a),src)-dist(where(b,c),src))
 const selected=rivals.find(v=>v.uid===uid)
 const direct=ordered.find(v=>canHit.some(m=>validTarget(b,u,m,where(b,v))))
 const target=b.objective==='capture'&&rivals.find(v=>v.uid===b.mark)
 // Evaluate actual legal aims, including indirect hits. Do not promote a
 // wall, immunity or a forecast that would also hit our own partner.
 let v=selected||target,options
 if(!v&&b.casts?.length){
  const pending=b.casts.slice().sort((a,d)=>a.at-d.at)
  for(const c of pending){
   const enemy=rivals.find(other=>other.uid===c.uid)
   if(!enemy)continue
   const choice=compareOpponent(b,enemy,enemy.i,false)
   if(!choice?.rows.some(row=>stopsCharge({charging:c},row)))continue
   v=enemy
   if(!includeWalk)options=choice
   break
  }
 }
 v||=direct||ordered[0]
 options??=compareOpponent(b,v,v.i,includeWalk)
 if(!options)return
 const {rows}=options
 const best=strongest(rows)
 const charging=b.casts?.filter(c=>c.uid===v.uid).sort((a,d)=>a.at-d.at)[0]
 return {v,rivals,rows,best,charging}
}

export function comparisonHead(read){
 if(!read)return ''
 const {v,rivals}=read
 const buttons=rivals.map(w=>btn('compareFoe:'+w.uid,artFace(w,31),'read-foe'+(w===v?' chosen':''),'Compare moves against '+w.name+' · '+w.types.join(' / '),'aria-pressed="'+(w===v)+'"')).join('')
 return '<div class="read-match" data-vs="'+v.uid+'"><div><strong><span class="read-prefix">Moves vs. </span>'+esc(v.name)+'</strong><small>'+v.types.join(' / ')+' · '+v.hp+' HP</small></div><div class="read-picks" role="group" aria-label="Compare against">'+buttons+'</div></div>'
}

// Never advertise an indirect interrupt if it will also hit a friend,
// strand a catch or arrive after the launch. Reuse the exact legal aim.
export const stopsCharge=(read,row)=>!!(read?.charging&&row?.hit?.interrupted&&!row.risk&&!row.blocked&&!row.m.delay&&row.aim!=null)
export function comparisonLine(read,index){
 if(!read)return ''
 const e=read.rows[index]
 if(!e)return ''
 const {m,hit,mult,risk,walk,blocked,support}=e
 const type=typeReading(m,mult,hit)
 const status=hit?.added?.[0]
 const updated=hit?.stats?.[0]
 const change=updated?statSummary(updated):status?conditionName(status):''
 const self=support&&statGroups[m.effect]?statWords(m):''
 const loss=hit?.delta?(hit.delta<0?'−':'+')+Math.abs(hit.delta)+' HP'+(hit.ko?' · KO':''):''
 const note=blocked||(self?(m.r?'Ally':'Self')+' · '+self:support)||(type==='Immune'?'':walk?'Move first':m.effect==='copy'?'Copy form':loss||(hit?.stopped?'1 HP left':change))
 const warning=risk?(e.impact.risks.length?e.impact.rows.find(r=>r.friendly&&!r.hazard)?'Friendly fire':e.impact.rows.find(r=>r.friendly)?.hazard:'Check risk'):''
 const why=warning||(!hit||hit.immune?'':m.delay?'Charged':!e.direct&&m.r?'Indirect':'')
 const cls=type==='Immune'||type==='Alert'?'immune':mult>1?'strong':mult<1?'weak':''
 return '<span class="read-line '+cls+'">'+(type?'<span>'+type+'</span>':'')+
  (note?'<b>'+esc(note)+'</b>':'')+(why?'<em class="'+(warning?'caution':'')+'">'+esc(why)+'</em>':'')+
  (stopsCharge(read,e)?'<em class="stop-charge">'+ico('ShieldCheck',13)+'Stops '+esc(read.charging.name)+'</em>':'')+
  (e===read.best?'<em class="best-hit">'+ico('ChevronsUp',14)+recommendation(read.rows,e)+'</em>':'')+'</span>'
}

// A suggestion must be legal here, hit the same opponent and require a
// separate preview. A risk flagged by the engine is never a recommendation.
export function betterHit(b,m,p,uid){
 const u=active(b),v=unit(b,uid),row=p?.rows.find(q=>q.uid===uid)
 if(!v?.hp||v.side===u.side||!row||!m?.p||m.p<0||m.item||b.lesson!=null||row.ko||row.stopped||p.objectiveRisk||p.trailRisk||p.shinyRisk?.length)return
 if(b.objective==='capture'&&v.uid===b.mark)return
 const options=compareOpponent(b,v,v.i,false)
 if(!options)return
 const best=strongest(options.rows.filter(e=>e.m.name!==m.name))
 if(!best||best.hit.delta>=Math.min(0,row.delta))return
 return best
}


