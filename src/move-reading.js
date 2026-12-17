import {active,actions,alive,unit,affordable,tooLate,validTarget,where} from './combat.js'
import {conditionName,statGroups,changes,statLabels} from './battle-stats.js'
import {dist} from './boards.js'
import {compareOpponent} from './opponent.js'
import {artFace,esc,btn,ico} from './icons.js'

// A move like Dig aims at an empty square but strikes its neighbors.
export const supportArea=m=>['ally','wild','fallen','pokemon'].includes(m.target)||m.target==='empty'&&!m.p||m.effect==='weather'

export function typeReading(m,mult,hit){
 if(m.item||supportArea(m))return ''
 if(hit?.blockedBy==='Alert')return 'Alert'
 if(hit?.immune&&!hit.stopped||mult===0)return 'Immune'
 if(m.p<=0||mult==null)return ''
 return mult>1?'Super effective ×'+mult:mult<1?'Resisted ×'+mult:'Neutral'
}
export const strongest=entries=>entries.filter(e=>e.m.p>0&&e.hit?.delta<0&&!e.risk&&!e.blocked)
 .sort((a,b)=>a.hit.delta-b.hit.delta||Number(!!a.m.recharge)-Number(!!b.m.recharge)||a.m.delay-b.m.delay||a.m.c-b.m.c)[0]

export const recommendation=(rows,best)=>rows.some(e=>e.risk&&e.hit?.delta<best.hit.delta)?'Best safe hit':'Most damage'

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
 const v=selected||direct||ordered[0]
 const options=compareOpponent(b,v,v.i,includeWalk)
 if(!options)return
 const {rows}=options
 const best=strongest(rows)
 return {v,rivals,rows,best}
}

export function comparisonHead(read){
 if(!read)return ''
 const {v,rivals}=read
 const buttons=rivals.map(w=>btn('compareFoe:'+w.uid,artFace(w,31),'read-foe'+(w===v?' chosen':''),'Compare moves against '+w.name+' · '+w.types.join(' / '),'aria-pressed="'+(w===v)+'"')).join('')
 return '<div class="read-match" data-vs="'+v.uid+'"><div><strong><span class="read-prefix">Moves vs. </span>'+esc(v.name)+'</strong><small>'+v.types.join(' / ')+' · '+v.hp+' HP</small></div><div class="read-picks" role="group" aria-label="Compare against">'+buttons+'</div></div>'
}

export function comparisonLine(read,index){
 if(!read)return ''
 const e=read.rows[index]
 if(!e)return ''
 const {m,hit,mult,risk,walk,blocked,support}=e
 const type=typeReading(m,mult,hit)
 const status=hit?.added?.[0]
 const updated=hit?.stats?.[0]
 const change=updated?statLabels[updated.key]+' '+updated.before+' → '+updated.value:status?conditionName(status):''
 const self=support&&statGroups[m.effect]?statGroups[m.effect].map(k=>changes[k].short).join(' · '):''
 const loss=hit?.delta?(hit.delta<0?'−':'+')+Math.abs(hit.delta)+' HP'+(hit.ko?' · KO':''):''
 const note=blocked||(self?(m.r?'Ally':'Self')+' · '+self:support)||(type==='Immune'?'':walk?'Move first':m.effect==='copy'?'Copy form':loss||(hit?.stopped?'1 HP left':change))
 const warning=risk?(e.impact.risks.length?'Friendly fire':'Check risk'):''
 const why=warning||(!hit||hit.immune?'':m.delay?'Charged':!e.direct&&m.r?'Indirect':'')
 const cls=type==='Immune'||type==='Alert'?'immune':mult>1?'strong':mult<1?'weak':''
 return '<span class="read-line '+cls+'">'+(type?'<span>'+type+'</span>':'')+
  (note?'<b>'+esc(note)+'</b>':'')+(why?'<em class="'+(warning?'caution':'')+'">'+esc(why)+'</em>':'')+
  (e===read.best?'<em class="best-hit">'+ico('ChevronsUp',14)+recommendation(read.rows,e)+'</em>':'')+'</span>'
}

// A suggestion must be legal here, hit the same opponent and require a
// separate preview. A risk flagged by the engine is never a recommendation.
export function betterHit(b,m,p,uid){
 const u=active(b),v=unit(b,uid),row=p?.rows.find(q=>q.uid===uid)
 if(!v?.hp||v.side===u.side||!row||!m?.p||m.p<0||m.item||b.lesson!=null||row.ko||row.stopped||p.objectiveRisk||p.trailRisk||p.shinyRisk?.length)return
 const options=compareOpponent(b,v,v.i,false)
 if(!options)return
 const best=strongest(options.rows.filter(e=>e.m.name!==m.name))
 if(!best||best.hit.delta>=Math.min(0,row.delta))return
 return best
}


