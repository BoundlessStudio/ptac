import {species,costForLevel,canEvolve,skillPoints} from './roster.js'
import {moves} from './rules.js'
import {esc,btn,ico,artFace,label,dexno} from './icons.js'
import {badge,nameOf} from './ui.js'
import {completeDex} from './collection.js'

export function joined(c,r){
 if(!r.arrivals?.length)return r.names?.length?'<p>Joined your collection · '+esc(r.names.join(', '))+'</p>':''
 const diploma=completeDex(c)&&r.arrivals.some(g=>g.first)?btn('diploma',ico('Trophy',30)+'<span><b>Pokédex complete!</b><small>151 species · Shiny Charm earned</small></span>'+ico('ChevronRight',19),'complete-prize'):''
 return diploma+'<div class="joins">'+r.arrivals.map(({index,first})=>{
  const m=c.box[index]
  if(!m)return ''
  const s=species[m.id],inParty=c.order.includes(index)
  return `<div class="new-partner">${artFace(m,60)}
   <div>${label(first?'New Pokédex entry':m.met?.guardian?'Guardian joined':'Caught')}
    <b>${m.luminous?'✦ ':''}${nameOf(m)} · Lv. ${m.level}</b>
    <small>${dexno(m.id)} ${s.name} · ${inParty?'Joined your party':'Sent to storage'}</small></div>
   <aside>${btn('newDex:'+index,'Pokédex','mini')+btn('newName:'+index,'Nickname','mini')}</aside></div>`
 }).join('')+'</div>'
}
export function growth(c,r){
 if(!r.growth?.length)return (r.gained?.length?'<p>Level up · '+esc(r.gained.join(', '))+'</p>':'')+(r.learned?.length?'<p>New moves · '+esc(r.learned.join(', '))+'</p>':'')
 const rows=r.growth.map(g=>{
  const m=c.box[g.index]
  if(!m)return ''
  const paths=species[m.id].evolutions
  const evolve=paths.map((e,i)=>canEvolve(m,e,c)?btn('newEvolution:'+g.index+':'+i,
   artFace(e[0],27)+'Evolve into '+species[e[0]].name+ico('ChevronRight',14),'mini evolve-now'):'').join('')
  const train=skillPoints(m)&&(g.choices||r.badge)?btn('newTraining:'+g.index,ico('PlusCircle',14)+'Train stats · '+skillPoints(m),'mini train-now'):''
  const level=m.level>g.from?'Lv. '+g.from+' → '+m.level:'Lv. '+m.level
  const learned=g.moves.map(k=>m.moves.includes(k)?
   '<span class="equipped">'+ico('CircleCheck',15)+' '+esc(k)+' equipped</span>':
   btn('newMove:'+g.index+':'+k,badge(moves[k].type,true)+esc(k)+ico('ChevronRight',15),'mini','Compare '+k)).join('')
  const percentage=m.level===55?100:Math.min(100,100*m.xp/costForLevel(m.level))
  return `<div class="xp-row${learned?' learned':''}">${artFace(m,44)}<div>
   <div class="between"><b>${nameOf(m)}</b><span class="${g.from<m.level?'gain':''}">${level}</span></div>
   <div class="gain-bar" role="meter" aria-label="${nameOf(m)} EXP" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percentage)}" aria-valuetext="${m.level===55?'Maximum level':m.xp+' of '+costForLevel(m.level)+' EXP'}"><i style="width:${percentage}%"></i></div>
   ${train||evolve?'<div class="reward-options">'+evolve+train+'</div>':''}
   </div><b>${g.xp?'+'+g.xp+' EXP':'MAX'}</b>
   ${learned?'<div class="new-moves">'+learned+'</div>':''}</div>`
 }).join('')
 return `<section class="party-growth">${r.growth.some(g=>g.moves.length)?'<p>Choose a new move to compare it with your four. You can also equip it later in Party.</p>':''}${rows}</section>`
}
