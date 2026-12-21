import {conditionName} from './battle-stats.js'
import {active,unit,where} from './combat.js'
import {compareOpponent} from './opponent.js'
import {formNameOf} from './transform.js'
import {artFace,btn,esc,ico} from './icons.js'
import {badge,nameOf,typeIcon} from './ui.js'
import {ballIcon} from './balls.js'
import {color} from './rules.js'
import {typeReading,strongest,recommendation,catchEstimate} from './move-reading.js'

function change(hit){
 if(hit.ko)return 'KO'
 if(hit.delta)return (hit.delta<0?'−':'+')+Math.abs(hit.delta)+' HP'
 if(hit.stopped)return '1 HP left'
 if(hit.immune)return hit.reason||'No effect'
 if(hit.added.length)return conditionName(hit.added[0])
 if(hit.stats?.length)return 'Stat reset'
 if(hit.landing!=null)return 'Displace'
 if(hit.copied)return 'Transform'
 return 'No HP loss'
}

function card(entry,index,best,rows){
 const {m,hit,impact,mult,walk,blocked,support,risk}=entry
 const type=typeReading(m,mult,hit)
 const info=blocked||support||(walk?'Move first':m.effect==='copy'?'Copy form':hit?.immune&&hit.reason==='No effect'?'Immune':change(hit))
 const note=entry===best?[recommendation(rows,entry)]:[]
 if(risk)note.push(impact.turn?.interruption?'Charge at risk':'Check risk')
 else if(hit?.interrupted)note.push('Breaks charge')
 else if(walk)note.push('Compare positions')
 else if(hit&&!entry.direct&&m.r)note.push('Indirect')
 if(hit?.added.length&&hit.delta&&!hit.ko)note.push(conditionName(hit.added[0]))
 if(hit?.afterCatch&&!hit.immune&&!hit.danger&&(hit.delta<0||hit.added.length))note.push('Catch '+catchEstimate(hit))
 if(hit?.danger)note.push('May faint')
 const kind=blocked?'unready':risk?'warning':mult>1?'advantage':mult<1?'resisted':''
 const icon=walk?'Footprints':risk?'TriangleAlert':'ChevronRight'
 const category=m.category||(m.p>0?'Attack':'Status')
 const outcome=type&&type!==info&&!support?'<span class="vs-type">'+type+'</span>':''
 return btn('tryMove:'+index,`<span class="vs-move">
  <span class="vs-name">${typeIcon(m.type,19)}<strong>${esc(m.name)}</strong></span>
  <small>${m.type} · ${category} · ${m.c} EP${m.delay?' · +'+m.delay:m.recharge?' · Skip next turn':''}</small>
  </span><span class="vs-outcome">${outcome}<b>${esc(info)}</b>${note.length?'<small>'+esc(note.join(' · '))+'</small>':''}</span>${blocked?'':ico(icon,16)}`,
  'vs-option '+kind,'','style="--element:'+color(m.type)+'"'+(blocked?' disabled':''))
}

export function showOpponent(app,uid,preferred){
 const b=app.b,u=active(b),v=unit(b,uid)
 if(!app.player()||app.home||app.editor||!v||app.formation||app.guiding())return
 const pick=compareOpponent(b,v,preferred)
 if(!pick)return
 app.auto=false;clearTimeout(app.autoTimer)
 app.foePick=pick
 const {wild,ball,rows}=pick,best=strongest(rows)
 const face=artFace(v,65)
 const health=`<span class="vs-hp"><i style="width:${v.hp/v.max*100}%"></i></span><b>${v.hp}/${v.max} HP</b>`
 const header=btn('inspect:'+uid+':opponent',face+'<span><span class="vs-types">'+v.types.map(t=>badge(t)).join('')+'</span>'+health+'</span><span class="vs-see">Inspect '+ico('ChevronRight',16)+'</span>','vs-foe')
 const leads=artFace(u,39)+'<strong>'+nameOf(u)+'</strong><span>'+ico('Zap',15)+u.energy+'/'+u.cap+' EP</span>'
 const help=wild&&ball?'Catch rates assume your best ball right after the move.':'Choose a move to preview its target and effects.'
 const choice=ball?btn('tryMove:ball',ballIcon(ball.name,27)+'<span><b>'+ball.name+'</b><small>'+(ball.blocked|| (ball.walk?'Move first':'Preview throw'))+'</small></span><strong>'+ball.chance+'%</strong>'+ico('ChevronRight',17),'vs-ball','',ball.blocked?'disabled':''):''
 const title=(wild&&v.luminous?'✦ ':'')+v.name+(v.transformed?' as '+formNameOf(v):'')
 const label=(wild?'Wild Pokémon · '+(app.c.caught.includes(v.id)?'Caught':'New species'):'Opponent')+' · Lv. '+v.level
 app.dialog('opponent',title,`<div class="vs-content">${header}<div class="vs-lead">${leads}</div>
  <div class="vs-rows">${rows.map((e,i)=>card(e,i,best,rows)).join('')}</div>
  ${wild?(choice||'<small>No Poké Balls in your Bag.</small>'):''}
  <p>${help}</p></div>`,{label,width:550,cls:'vs-dialog',foot:btn('close','Back to battle','secondary')+btn('foeReach',ico('Eye',16)+'Show reach','secondary')})
}

// Selecting a row only opens the normal aim or position preview. Walking,
// attacking, catching and accepting any warning keep their usual controls.
export function tryMove(app,arg){
 const b=app.b,pick=app.foePick
 if(app.page!=='opponent'||!pick||!app.player()||active(b).uid!==pick.actor)return
 const v=unit(b,pick.subject)
 if(!v?.hp||v.reserve)return
 const entry=arg==='ball'?pick.ball:pick.rows[Number(arg)]
 if(!entry||entry.blocked)return
 const {m,aim,walk}=entry
 app.close()
 app.back=m.item?'capture':'skills'
 app.select('aim',m,entry.support?null:v.uid)
 app.versus={uid:v.uid,preferred:pick.preferred}
 if(walk){
  if(app.compare(where(b,v),true))app.positions.fromMatch=true
  return
 }
 if(aim!=null||!m.r){
  app.kbd=app.target=aim??active(b).i
  app.redraw()
 }
}

