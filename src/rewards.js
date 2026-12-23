import {species,costForLevel,canEvolve,skillPoints,maxLevel} from './roster.js'
import {moveAwards} from './kanto/move-practice.js'
import {list} from './kanto/wording.js'
import {moves,color} from './rules.js'
import {esc,btn,ico,artFace,label,dexno} from './icons.js'
import {badge,nameOf} from './ui.js'
import {completeDex} from './collection.js'

export function faintedReport(c,b){
 if(b.end!=='win'||!b.reward?.xp)return ''
 const names=[]
 for(const v of b.units){
  if(v.side||v.npc||v.escort||!v.deployed||v.hp!==0)continue
  // A loan can share its battle slot with a new catch after settlement.
  const index=c.order[v.index],m=c.box[index]
  if(m?.condition===0&&m.id===v.id&&!b.reward.arrivals?.some(a=>a.index===index))names.push(nameOf(m))
 }
 if(!names.length)return ''
 const care=c.bag.Revive?'Use a Revive from your Bag or heal':'Heal'
 return `<div class="k-treatment">${ico('HeartPulse',19)}<span class="k-care-list"><span>${list(names)} fainted and earned no EXP.</span><small>${care} for free at a Pokémon Center.</small></span></div>`
}

export function joined(c,r){
 if(!r.arrivals?.length)return r.names?.length?'<p>Joined your collection · '+esc(r.names.join(', '))+'</p>':''
 const diploma=completeDex(c)&&r.arrivals.some(g=>g.first)?btn('diploma',ico('Trophy',30)+'<span><b>Pokédex complete!</b><small>151 species · Shiny Charm earned</small></span>'+ico('ChevronRight',19),'complete-prize'):''
 return diploma+'<div class="joins">'+r.arrivals.map(({index,first})=>{
  const m=c.box[index]
  if(!m)return ''
  const s=species[m.id],inParty=c.order.includes(index)
  return `<div class="new-partner">${artFace(m,60)}
   <div>${label(first?'New Pokédex entry':m.met?.guardian?'Legendary joined':'Caught')}
    <b>${m.luminous?'✦ ':''}${nameOf(m)} · Lv. ${m.level}</b>
    ${m.met?.level>m.level?'<small>Caught at Lv. '+m.met.level+' · Joined at your Badge limit</small>':''}
    <small>${dexno(m.id)} ${s.name} · ${inParty?'Joined your party':'Sent to storage'}</small></div>
   <aside>${btn('newDex:'+index,'Pokédex','mini')+btn('newName:'+index,'Nickname','mini')}</aside></div>`
 }).join('')+'</div>'
}
function resultMoves(c,growth){
 const groups=growth.flatMap(g=>{
  const m=c.box[g.index]
  if(!m)return []
  const {lessons,options}=moveAwards(m,g)
  return options.length?[{m,g,lessons,options}]:[]
 })
 if(!groups.length)return ''
 const featured=groups.flatMap(group=>group.lessons.map(p=>({group,...p})))
  .sort((a,b)=>b.level-a.level)[0]
 const compare=(group,k,feature=false)=>{
  const {m,g}=group
  return m.moves.includes(k)?'<span class="equipped">'+ico('CircleCheck',16)+(feature?' Equipped':' '+esc(k)+' equipped')+'</span>':
   btn('newMove:'+g.index+':'+k,feature?'Compare'+ico('ChevronRight',16):badge(moves[k].type,true)+esc(k),feature?'gold mini':'mini','Compare '+k+' for '+(m.nickname||species[m.id].name))
 }
 let banner=''
 if(featured){
  const {group,k,level}=featured,{m}=group,move=moves[k]
  banner=`<div class="move-moment" style="--move:${color(move.type)}">
   ${artFace(m,54)}<div><small>✦ New move · Lv. ${level} · ${nameOf(m)}</small>
   <strong>${badge(move.type,true)} ${esc(k)}</strong><span>${move.type} · ${move.category}</span></div>
   ${compare(group,k,true)}</div>`
 }
 let count=0
 const rest=groups.map(group=>{
  const {m,options}=group
  const others=options.filter(k=>group!==featured?.group||k!==featured.k)
  count+=others.length
  return others.length?'<div class="move-batch"><b>'+nameOf(m)+'</b><div>'+others.map(k=>compare(group,k)).join('')+'</div></div>':''
 }).join('')
 const library=count?'<details class="move-library"><summary>Move Reminder · '+count+(banner?' more':' available')+'</summary>'+rest+'</details>':''
 return '<div class="new-moves">'+banner+library+'<small>Try any move later for free in Party → Moves.</small></div>'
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
  const percentage=m.level===maxLevel?100:Math.min(100,100*m.xp/costForLevel(m.level))
  return `<div class="xp-row">${artFace(m,44)}<div>
   <div class="between"><b>${nameOf(m)}</b><span class="${g.from<m.level?'gain':''}">${level}</span></div>
   <div class="gain-bar" role="meter" aria-label="${nameOf(m)} EXP" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percentage)}" aria-valuetext="${m.level===maxLevel?'Maximum level':m.xp+' of '+costForLevel(m.level)+' EXP'}"><i style="width:${percentage}%"></i></div>
   ${train||evolve?'<div class="reward-options">'+evolve+train+'</div>':''}
   </div><b>${g.xp?'+'+g.xp+' EXP':'MAX'}</b>
</div>`
 }).join('')
 return `<section class="party-growth">${resultMoves(c,r.growth)}${rows}</section>`
}
