import {partyCare} from './kanto/alerts.js'
import {afterRelease} from './community/records.js'
import {gyms} from './kanto/leaders.js'
import {tmFor,tmEligible,teachTM,discount,fit,storeTMs,ownedTMs} from './kanto/care.js'
import {capFor,worldOpen} from './kanto/progress.js'
import {whereabouts,landmarks} from './kanto/atlas.js'
import {textButton,btn,ib,ico,label,esc,artFace,pad,dexno,cost} from './icons.js'
import {transformGuide} from './transform.js'
import {itemIcon} from './item-icons.js'
import {capacity,forSale,sellPrice} from './mart.js'
import {marketAction,updateOrder} from './mart-ui.js'
import {types,moves,moveInfo,items,gear,natures,natureText,color,altersStats,coverageMove} from './rules.js'
import {species,health,passives,instincts,ids,derive,getLearn,learnedAt,skillPoints,evoText,canEvolve,evolutionPlan,evolve,costForLevel,maxLevel,movementNames as walk} from './roster.js'
import {statKeys,statNames,statLong,trainingOptions,trainingTypes} from './training.js'
import {explain} from './terms.js'
import {practicePlan,moveAwards} from './kanto/move-practice.js'
import {reviewMoves} from './move-guide.js'
import {fieldStatus} from './status-ui.js'
import {fieldSkills} from './traversal.js'
import {bagTabs,tabFor,applyItemPlan,itemPlan,inactiveGear,medicine,stone,stoneFor} from './bag.js'
import {fieldSize,unit,effectiveness} from './combat.js'
import {party,contract,chapterFor,add,price,record,expedition} from './campaign.js'
import {dexIndex,completeDex} from './collection.js'
import {areaBar,dexCards,matchingSpecies,collectionAction,acquisition,ownerLink} from './collection-ui.js'
import {habitatPlan} from './kanto/sources.js'
import {pinTrail,trackable,progress,trailGoal,syncBattleTrail} from './trails.js'
import {trailSteps} from './kanto/trail-help.js'
import {activeHunt,trackingNote} from './hunt-ui.js'
import {badge,smallMove,typeIcon,stat,nameOf,meter} from './ui.js'
import {select} from './screens.js'
import {registerEvolution} from './kanto/rewards.js'
import {boxDefaults,evolutionWarning,releaseBlock,releaseDuplicate} from './storage.js'
import {profileRange,bindProfile,refreshProfileBar,restoreList} from './profile-nav.js'
import {partnerComparison,pcActions,storageControls,storageList,favoriteButton} from './storage-ui.js'
import {firstPartner} from './trainer.js'
import {battlefields} from './boards.js'
import {Viewer} from './viewer.js'
import {modelId,hasVariants,battleMotions} from './forms.js'

export const typesOf=id=>species[id].types.map(t=>badge(t)).join(' ')
const arrow=ico('ChevronRight',16)
const disabled=(a)=>a?'disabled':''
const broughtHome=(app,i)=>['win','escaped'].includes(app.b?.end)&&app.b.reward?.arrivals?.some(g=>g.index===i)
const partnerName=m=>m.nickname||species[m.id].name
function learnerName(c,index){
 const name=partnerName(c.box[index]),slot=c.order.indexOf(index)
 return slot>=0&&c.order.some(i=>i!==index&&partnerName(c.box[i])===name)?name+' (Party '+(slot+1)+')':name
}
const title=m=>esc((m.luminous?'✦ ':'')+partnerName(m))
const worth=(s)=>s.rarity===3?'Legendary':s.rarity===2?'Rare':s.rarity===1?'Uncommon':'Common'
const cash=c=>`<span class="money">${ico('Coins',17)} ${c.coins} ₽</span>`
const locked='<p class="note">This is your saved party. Visit Battle party for live HP and energy. Change moves, held items and training between battles.</p>'
const playButtons=`<div class="viewer-controls">
 ${ib('clip:spin','Rotate3D','Toggle rotation')+ib('clip:reset','Focus','Reset view')}
 ${btn('clip:melee','Strike','mini')+btn('clip:cast','Cast','mini')+btn('clip:victory','Cheer','mini')}
 ${ib('clip:cry','Volume2','Play cry')}</div>`
const view=id=>`<div class="figure" style="--t:${color(species[id].types[0])}"><div class="viewer"><span class="spinner"></span></div>${playButtons}</div>`
function card(c,index,limit=0,compare=''){
 const m=c.box[index],s=species[m.id],d=derive(m),evo=s.evolutions.some(e=>canEvolve(m,e,c))
 const p=c.order.indexOf(index),lead=p>=0&&fit(m)?c.order.slice(0,p).filter(i=>fit(c.box[i])).length:-1
 const hp=health(m,d.max),status=fieldStatus(m),starting=lead>=0&&lead<limit
 const marker=!hp?'Fainted':starting?'Lead '+pad(lead+1):p>=0?pad(p+1):dexno(m.id)
 const points=skillPoints(m)
 const next=evo?'Ready to evolve. See Gear & evolution.':points?points+' training choice'+(points>1?'s':'')+' available. See Training.':''
 const desc=[m.nickname,s.name,'Level '+m.level,starting&&marker,status,hp+' / '+d.max+' HP',m.favorite&&'Favorite',next].filter(Boolean)
 return textButton('detail:'+index,`<span class="rank-id">${marker}${m.favorite?ico('Star',13,'favorite-star'):''}</span>${artFace(m,83)}
 <div><div class="between"><b>${title(m)}</b><span>Lv. ${m.level}</span></div>
 <small>${s.types.join(' / ')} · ${compare||s.passive}${status&&hp?' · '+esc(status):''}</small>
 ${meter('HP',hp,d.max,'hp')}
 <div class="pins">${evo?'<em>'+ico('Sparkles',13)+'Ready to evolve</em>':points?'<em>'+ico('PlusCircle',13)+points+' training choice'+(points>1?'s':'')+'</em>':'<span>'+ico('Heart',13)+m.bond+'</span>'}
 ${m.held?'<span>'+itemIcon(m.held,18)+esc(m.held)+'</span>':''}</div></div>`,'mon-card'+(starting?' starting':hp?'':' fainted'),desc.join(' · '),next?'data-notice':'')
}
export {smallMove}
const statPaint=['#6cdaa1','#ffa279','#efca6b','#7fc4ff','#a9a1fc','#f78fc4']
function statBars(values,base=false){
 const sum=values.reduce((a,b)=>a+b,0)
 return `<section class="dex-stats">
  <div class="between">${label(base?'Base stats':'Battle stats')}<span>${base?'Total <b>'+sum+'</b>':'Includes training & gear'}</span></div>
  ${statLong.map((name,i)=>`<div class="dex-stat" style="--paint:${statPaint[i]}">
   <span>${name}</span><b>${values[i]}</b><div><i style="width:${Math.min(100,values[i]*100/(base?255:[360,110,90,110,90,210][i]))}%"></i></div></div>`).join('')}
 </section>`
}
function moveList(c,m,edit){
 const deck=getLearn(m),next=practicePlan(m.id).find(p=>p.level>m.level&&!deck.includes(p.k)),skills=fieldSkills(m)
 if(m.id===132)return `<p>${transformGuide}</p><div class="move-load"><div class="move-row">${smallMove('Transform')}</div></div>
  <div class="note">Only move · If there’s nobody on the field to copy, Ditto can use Struggle.</div>
  ${btn('entryMoves:132',ico('BookOpen',15)+'Pokédex','mini')}`
 return `<p>${edit?'Choose a slot to try a move. The Move Reminder is free. Coverage moves attack with a different type.':'These moves are equipped for battle.'}</p>
 <div class="move-load">${m.moves.map((k,i)=>btn('moveSlot:'+i,smallMove(k),'move-row',null,disabled(!edit))).join('')}</div>
 ${edit&&ownedTMs(c).length?'<div class="k-chips tm-list">'+ownedTMs(c).map(k=>btn('learnTM:'+k,'TM · '+k+' · '+(deck.includes(k)?'Known':tmEligible(c,m,k)?'Teach':'Incompatible'),'k-chip','',disabled(!tmEligible(c,m,k)))).join('')+'</div>':''}
 ${skills.length?'<p class="traversal-note"><b>Field skills · '+skills.join(' · ')+'</b> · No battle slot needed.</p>':''}
 <div class="note">${deck.length} moves available${next?' · Next spotlight at Lv. '+next.level:''}</div>
 ${next?'<div class="move-row next-move">'+smallMove(next.k)+'</div>':''}
  ${btn('entryMoves:'+m.id,ico('BookOpen',15)+'Full move list','mini')}`
}
function training(m,edit){
 const s=species[m.id],branches=trainingTypes(s.types),d=derive(m)
 return `<div class="between"><h3>Stat training · ${skillPoints(m)} available</h3>${btn('resetTalents','Reset','mini',null,disabled(!m.skills.length||!edit))}</div>
 <p>Pick one per row in order. Reset for free.${s.types.length===1?' Single types share Balance.':''}</p>
 ${!edit?'<p class="note">Train between battles, outside a League run.</p>':''}
 <details class="study-moves"><summary>Current moves · ${['Physical','Special','Status'].map(cat=>m.moves.filter(k=>moves[k].category===cat).length+' '+cat).join(' / ')}</summary>${m.moves.map(k=>'<div class="move-row">'+smallMove(k)+'</div>').join('')}</details>
 <div class="tree-head">${branches.map(t=>t==='Balance'?'<span>'+ico('Diamond',15)+'Balance</span>':badge(t)).join('')}</div>
 <div class="tree">${trainingOptions(s.types).map((pair,i)=>{
  const tier=i>>1,on=m.skills.includes(i),open=m.skills.length===tier&&skillPoints(m)>0&&edit
  const tint=i%2&&!s.types[1]?'#f5d386':color(branches[i%2])
  // Whitespace separates the bonus from the starting stat in the button's accessible name.
  const values=pair.map(({key,name,value})=>`<span>${name} <b>+${value}</b>${open?' <small>'+d[key]+' → '+(d[key]+value)+'</small>':''}</span>`).join(' ')
  const level=4*(tier+1)
  const why=on?'Trained':!edit?'Train between battles, outside a League run':open?'Available':m.level<level?'Reach level '+level:tier<m.skills.length?'Reset to change this choice':'Choose an earlier row first'
  return textButton('learn:'+i,`<strong>${on?ico('CircleCheck',15)+' Trained':(m.level<level?ico('Lock',13):'')+' Lv. '+level}</strong>${values}`,(on?'learned':open?'can-train':''),branches[i%2]+' · '+why,'style="--path:'+tint+'" '+disabled(!open))
 }).join('')}</div>`
}


function gearList(c,m,edit){
 const describe=k=>{
  if(!k)return 'Remove held gear'
  if(!stone(k))return esc([gear[k][0],inactiveGear(m,k)].filter(Boolean).join(' '))
  const s=species[m.id],path=s.evolutions.find(([,method,v])=>method==='Item'&&v===k)
  return path?'Evolves '+title(m)+' into '+species[path[0]].name+'. Preview below.':'No effect on '+title(m)+'.'
 }
 const options=Object.keys(gear).filter(k=>c.bag[k]||m.held===k)
 return `<h3>Held item</h3><p>Replaced items return to your bag. Evolution uses a matching held item first.</p>
 ${!edit?'<p class="note">Change held items and evolve between battles, outside a League run.</p>':''}
 <div class="role-list">${['',...options].map(k=>btn('equip:'+k,`<span>${itemIcon(k,32)||ico(m.held===k?'CircleCheck':'Package',18)}</span><span><b>${k||'No item'}</b> <small>${describe(k)}</small></span>${k&&m.held!==k?'×'+c.bag[k]:''}`,m.held===k?'current':'',null,disabled(!edit))).join('')}</div>
 <h3>Evolution</h3>${evolutions(c,m,edit)}`
}
function evolutions(c,m,edit){
 const list=species[m.id].evolutions
 return list.length?list.map((e,i)=>{
  const ready=canEvolve(m,e,c)
  const why=ready?edit?'Preview evolution':'Requirement met':e[1]==='Item'?'Needed in the Bag or held by this Pokémon':'Requirement not met'
  return btn('evolve:'+i,artFace(e[0],42)+'<b>'+esc(evoText(e))+'<small>'+why+'</small></b>'+ico(ready?'Sparkles':'Lock',ready?19:17),'evolution',null,disabled(!edit||!ready))
 }).join(''):'<p>This is its final form.</p>'
}
function evolutionPreview(c,m,next){
 const warning=evolutionWarning(c,m,next)
 const future=species[next.id].learn.flatMap((k,i)=>{const level=learnedAt(i,species[next.id]);return level>m.level&&!getLearn(next).includes(k)?['Lv. '+level+' '+k]:[]}).slice(0,3)
 const first=species[m.id],last=species[next.id],move=last.learn[0]
 const before=derive(m),after=derive(next)
 const partner=(v,s)=>`<div class="evo-partner">
  ${artFace(v,70)}<div><b>${s.name}</b><div>${typesOf(v.id)}</div>
  <small>${walk[s.mode]}</small></div></div>`
 const numbers=[['max','HP'],['attack','Attack'],['defense','Defense'],['spAttack','Sp. Atk'],['spDefense','Sp. Def'],['speed','Speed'],['steps','Steps'],['jump','Jump'],['cap','Energy']]
 const stats=numbers.map(([k,name])=>{
  const a=before[k],b=after[k]
  return `<div><small>${name}</small><span>${a} ${ico('ArrowRight',13)} <b class="${b>a?'up':b<a?'down':''}">${b}</b></span></div>`
 }).join('')
 const passive=first.passive===last.passive?first.passive:first.passive+' → '+last.passive
 const swap=m.moves.includes(move)?'':`<div class="evo-teach"><div>${smallMove(move)}</div>
  <label>After evolution ${select('Evolution move',[-1,...m.moves.map((_,i)=>i),...(m.moves.length<4?[m.moves.length]:[])],m.moves.length<4?m.moves.length:-1,['Keep my moves',...m.moves.map(k=>'Replace '+k),...(m.moves.length<4?['Use empty slot']:[])])}</label><div class="outgoing-move"></div></div>`
 return `<div class="evo-preview">
 <div class="evo-pair">${partner(m,first)}${ico('ArrowRight',21)}${partner(next,last)}</div>
 <div class="evo-stats">${stats}</div>
 ${warning?'<div class="evo-note branch-warning">'+ico('TriangleAlert',17)+'<span>'+esc(warning)+'</span></div>':''}
 ${future.length?'<div class="evo-upcoming"><b>Up next</b> · '+esc(future.join(' · '))+'</div>':''}
 <div class="evo-ability"><p><b>${passive}</b> ${esc(passives[last.passive])}</p></div>
 ${swap}
 <p class="evo-details">You keep every learned move. Training follows the evolved types.${m.held==='Eviolite'&&inactiveGear(next,'Eviolite')?' Eviolite will stop boosting both defenses. Try another held item after evolving.':''}</p>
 </div>`
}
function bio(c,m,edit){
 const s=species[m.id],d=derive(m),status=fieldStatus(m)
 const care=!edit?'':fit(m)?'Visit a Pokémon Center or use Full Heal or Full Restore.':'Use a Revive from your Bag or visit a Pokémon Center for free care.'
 return `<div class="mon-stats">${status?'<p class="partner-health"><strong>'+esc(status)+'</strong> '+care+'</p>':''}<div class="row">${typesOf(m.id)} <span>${walk[s.mode]} · ${d.steps} steps · Jump ${d.jump}</span></div>
 ${statBars(statKeys.map(k=>d[k]))}
 ${meter('HP',health(m),d.max,'hp')}
 ${m.level<maxLevel?meter('XP',m.xp,costForLevel(m.level),'ep'):'<p>Maximum level</p>'}
 <div class="between"><span class="stat">${ico('Heart',16)}<b>${m.bond}</b> ${explain('Friendship')}</span>${stat('Zap',d.cap,'Energy')+stat('Package',m.held||'No item','')}</div>
 <div class="rule"><h3>${ico('Star',18)} ${s.passive}</h3><p>${passives[s.passive]}</p><p>${m.nature} · ${natureText[natures.indexOf(m.nature)]}</p>
 ${m.held?'<p><b>'+esc(m.held)+'</b> · '+esc([gear[m.held][0],inactiveGear(m)].filter(Boolean).join(' '))+'</p>':''}
 <details class="individual"><summary>Individual values (IVs)</summary><p>Each stat includes this Pokémon’s own bonus, from 0 to 3.</p>
 <div>${statNames.map((label,i)=>'<span>'+label+' <b>+'+(m.iv[i]||0)+'</b></span>').join('')}</div></details></div>
 ${s.evolutions.length?evolutions(c,m,edit):''}
 <div class="row">${btn('entry:'+m.id,ico('BookOpen',15)+'Pokédex','mini')+btn('rename','Nickname','mini',null,disabled(!edit))}</div></div>`
}
function trailBox(c,id,app){
 if(!trackable(id))return ''
 const active=c.trail===id,clues=progress(c,id),ready=clues===trailGoal
 const {when,access,place}=habitatPlan(c,id)
 const lock=[when?'Wild sightings and clues unlock '+when+'.':'',access?place.name+' · '+access:''].filter(Boolean).join(' ')
 const help=lock?'Pin for later. '+lock:ready?(active?'Guaranteed in each new group in its habitat until caught.':'Resume tracking to guarantee sightings in its habitat until caught.'):
  trailSteps(c,clues)+' Two clues guarantee sightings until caught.'
 const swap=!active&&c.trail?'Switch from '+species[c.trail].name+' and keep your clues.':''
 const credit=trackingNote(app)||(c.hunt?.revealed?'Scouted groups stay fixed. New guarantees apply to the next group.':'')
 const note=[swap,credit].filter(Boolean).join(' ')
 return `<div class="trail-box ${active?'following':''}">
  ${textButton('pinTrail:'+id,ico(active?'MapPinned':'Footprints',16)+(active?'Stop tracking':'Track '+species[id].name),'secondary',swap||(active?'Keep your clues':'Mark habitats on the atlas'),'aria-pressed="'+active+'"')}
  <div><b>${active?'Tracking · ':''}${ready?'Trail found':clues+' / '+trailGoal+' clues'}</b><small>${help}</small>${note?'<small class="trail-credit">'+esc(note)+'</small>':''}</div>
 </div>`
}
function family(s){
 let root=s
 while(species[root.parent])root=species[root.parent]
 const stages=(v,method='Basic form')=>{
  const here=v.id===s.id
  return btn('entry:'+v.id,artFace(v.id,48)+`<div><small>${dexno(v.id)} · ${method}</small><b>${v.name}</b></div><div class="row">${typesOf(v.id)}</div>`+(here?ico('CircleCheck',17):arrow),'evolution dex-family'+(here?' selected':''),v.name,here?'aria-current="true" disabled':'')+
   v.evolutions.map(e=>stages(species[e[0]],evoText(e).split(' • ')[1])).join('')
 }
 return `<div>${stages(root)}<p class="note">${root.evolutions.length?'Select a form to see its stats and moves. Open Gear & evolution in your party to evolve.':'This Pokémon has no evolutions in this region.'}</p></div>`
}
function dexPanel(app,s,tab,filter='All'){
 const {c}=app
 const {id}=s
 if(tab==='moves'){
  const categories=['All','Physical','Special','Status','Coverage','Stat changes','Gym TMs','Celadon TMs']
  const store=filter==='Celadon TMs'
  const machines=(store?storeTMs.map(tm=>({tm,name:'Celadon'})):gyms).filter(g=>tmFor(id,g.tm))
  if(store||filter==='Gym TMs')return `<div><div class="dex-moves-header"><b>Reusable TMs</b>${select('Move category',categories,filter)}</div>
   <p class="dex-hint">${store?'Buy these at the Celadon Department Store.':'Defeat the Leader to get their TM.'} Teach it from Party → Moves, then pick a slot in the Move Reminder.</p>
   <div class="dex-moves">${machines.map(g=>`<div class="move-row"><span class="learn-level">${g.name}</span>${smallMove(g.tm,ownedTMs(c).includes(g.tm)?'<em>Owned</em>':'')}</div>`).join('')||'<p class="empty">This Pokémon can’t learn any of these TMs.</p>'}</div></div>`
  const plan=practicePlan(id)
  const hint=filter==='Coverage'?'Attacks outside this Pokémon’s types. Normal moves are excluded because they never hit a weakness.':filter==='Stat changes'?'Stages stack from −6 to +6. Healing keeps them. Recall clears them. Baton Pass transfers them. Haze and Clear Smog reset them.':'Levels show when moves become available. Level-ups spotlight one at a time. Equip up to four. '+explain('EP')+' is the energy cost per use.'
  return `<div><div class="dex-moves-header"><b>Moves by level</b>${select('Move category',categories,filter)}</div>
   <p class="dex-hint">${id===132?transformGuide:hint}</p>
   <div class="dex-moves">${s.learn.map((k,i)=>{
    if(filter==='Coverage'?!coverageMove(s,moves[k]):filter==='Stat changes'?!altersStats(moves[k]):filter!=='All'&&moves[k].category!==filter)return ''
    const lesson=plan.find(p=>p.k===k)
    return `<div class="move-row" data-level="${learnedAt(i,s)}"><span class="learn-level">Lv. ${learnedAt(i,s)}</span>${smallMove(k,i<4?'<em>Starter</em>':lesson?'<span class="dex-spotlight">✦ Spotlight · Lv. '+lesson.level+'</span>':'')}</div>`
   }).join('')||'<p class="empty">No '+filter.toLowerCase()+' moves.</p>'}</div></div>`
 }
 if(tab==='family')return family(s)
 const table=types.map(t=>[t,effectiveness({type:t,p:1},s)]).filter(([,v])=>v!==1)
 const vs=(heading,list)=>!list.length?'':`<div class="dex-affinity"><b>${heading}</b><div>${list.sort((a,b)=>b[1]-a[1]).map(([t,v])=>`<span>${badge(t)}<small>×${v}</small></span>`).join('')}</div></div>`
 return `${statBars(s.base,true)}
 <div class="dex-ability"><div class="between"><h3>${ico('Sparkles',17)} ${s.passive}</h3>${label('Ability')}</div><p>${passives[s.passive]}</p></div>
 <div class="dex-matchups">${vs('Weak to',table.filter(([,v])=>v>1))}${vs('Resists',table.filter(([,v])=>v>0&&v<1))}${vs('Immune',table.filter(([,v])=>v===0))}</div>
 <div class="rule"><h3>${ico('MapPin',17)} ${trackable(id)?'Habitats':'Where to find it'}</h3>${acquisition(app,id)}<p><b>${instincts[s.style][0]}</b> · ${instincts[s.style][1]}</p><div id="trail-box">${trailBox(c,id,app)}</div></div>`
}
const dexTabs=(s,tab)=>`<nav class="tabs">${[['stats','Overview'],['moves','Moves · '+s.learn.length],['family','Evolution']].map(([k,t])=>btn('dexTab:'+k,t,k===tab?'active':'','',`aria-pressed="${k===tab}"`)).join('')}</nav>`


export const teamScreens={
 showViewer(id,luminous=false,former=0){
  this.previewId=id;this.previewShiny=luminous
  const el=this.modal.querySelector('.viewer')
  this.viewer??=new Viewer()
  const reveal=former?()=>{
   if(el.isConnected&&this.previewId===id&&this.page==='evolution')this.audio.cry(id,true)
  }:null
  this.viewer.show(el,id,luminous,this.b.units.map(modelId),this.settings.reduced?0:former,reveal).then(()=>{
   if(el.isConnected&&this.viewer.actor&&this.page==='dexEntry'&&this.previewId===id){
    const controls=el.nextElementSibling
    controls.innerHTML=motionPicker(Object.keys(this.viewer.actor.actions))
   }
  }).catch(e=>{if(el.isConnected)el.innerText=e.message})
 },
 hideViewer(){this.viewer?.stop()},
 showTeam(tab){
  const c=this.c,origin=this.page==='profile'&&this.profileOrigin
  this.profileOrigin=null
  if(!['team','profile','swap','releasePartner'].includes(this.page)){
   this.teamBack=this.page==='brief'?'returnBrief':['centre','leagueDesk'].includes(this.page)?this.page:['world','choice'].includes(this.page)?'world':'menu'
   this.pc=boxDefaults();this.pcTop=0
  }
  this.pc??=boxDefaults()
  this.partnerCard=false
  this.boxTab=tab||'party'
  const pc=this.boxTab==='box',stored=c.box.length-c.order.length
  const editable=this.home&&!c.league
  const header=`<div class="k-party-summary"><span>Badge limit · Lv. ${capFor(c)}</span> ${editable&&worldOpen(c)?btn('reminder',ico('BookMarked',15)+'Move Reminder','mini'):''}</div><nav class="tabs">${btn('team:party','Party · '+c.order.length+' / 6',this.boxTab==='party'?'active':'')+btn('team:box','PC Storage · '+stored,this.boxTab==='box'?'active':'')}</nav>`
  const q=editable&&(this.teamBack==='returnBrief'&&this.preview?contract(c,this.preview):chapterFor(c))
  const limit=q?(q.fieldLimit||fieldSize(q.level)):0,team=party(c),ready=team.filter(fit).length
  const count=Math.min(limit,ready)
  const leads=!count?'No partners ready.':count===1?'One partner starts alone.':'The first '+count+' partners still standing start on the field.'
  const help=team.length>ready?'Fainted partners wait until you use a Revive or heal at a Pokémon Center.':team.length>1?'Choose a partner, then Switch position to change your leads.':'Add a partner from the PC or go on a wild expedition.'
  const order=limit&&this.boxTab==='party'?`<div class="squad-brief">${ico('Ball',17)}<span>${this.teamBack==='returnBrief'?'This mission':'Next battle'} · ${leads} ${help}</span></div>`:''
  const cards=pc?'':c.order.map(i=>card(c,i,limit)).join('')
  const add=editable&&!pc&&c.order.length<6?btn('team:box',ico('Plus',26)+'Add to party','add-seat'):''
  const partyGrid=`<div class="team-grid">${cards+add}</div>`
  const box=pc&&stored?storageControls(this.pc,select)+'<div id="pc-list"></div>':pc?'<p class="empty">New Pokémon join your party until you have six. Additional catches go to your PC.</p>':''
  const care=editable&&!pc?partyCare(c):''
  const notice=care?'<div class="k-treatment">'+ico('HeartPulse',19)+care+'</div>':''
  this.dialog('team','Party & storage',header+notice+order+(pc?box:partyGrid)+(editable?'':locked),{
   label:(c.trainer?.name||'Trainer')+' · '+c.box.length+' Pokémon',width:924,back:this.teamBack,
   foot:editable?btn('back','Done','gold'):btn('back','Return','secondary')})
  if(pc&&stored)this.pcGrid(false)
  if(origin&&tab===origin.tab)restoreList(this.modal,c,origin)
 },
 pcGrid(reset=true){
  const el=this.modal.querySelector('#pc-list')
  if(!el||!this.pc)return
  if(reset){this.pc.page=0;this.pcTop=0}
  el.innerHTML=storageList(this.c,this.pc,card)
  this.modal.querySelector('.dialog-body').scrollTop=this.pcTop||0
 },
 profile(i,tab='bio',step=''){
  if(!Number.isInteger(i)||!this.c.box[i])return
  if(this.page==='team'){
   const top=this.modal.querySelector('.dialog-body').scrollTop
   if(this.boxTab==='box')this.pcTop=top
   this.profileOrigin={tab:this.boxTab,top,member:this.c.box[i]}
  }else if(this.page==='trainer')this.profileOrigin=null
  else if(this.page==='reminder')this.profileOrigin={tab:'party',back:'reminder'}
  if(this.page==='trainer'||this.page==='team')this.partnerCard=this.page==='trainer'
  const from=this.page==='profile'&&this.modal.querySelector('.dialog-body')
  const scrolled=from&&from.scrollTop>0
  const offset=scrolled&&Math.max(0,from.querySelector('.detail-box').getBoundingClientRect().top-from.getBoundingClientRect().top)
  this.monIndex=i;this.profileTab=tab
  const c=this.c,m=c.box[i],s=species[m.id],active=c.order.includes(i),edit=this.home&&!c.league
  const points=skillPoints(m)
  const tabs=[['bio','Summary'],['moves','Moves'],['training','Training'+(points?' · '+points:'')],['gear','Gear & evolution']]
  const body=tab==='bio'?bio(c,m,edit):tab==='moves'?moveList(c,m,edit&&worldOpen(c)):tab==='training'?training(m,edit):gearList(c,m,edit)
  const storage=edit&&!active&&tab==='bio'&&this.home&&!this.resume?'<div id="pc-actions">'+pcActions(c,i)+'</div>':''
  const text=`<div class="profile-layout"><div>${view(m.id)}<div class="mon-caption"><div class="individual-name">${label(dexno(m.id)+' · '+s.name)}${favoriteButton(m)}</div><h3>${title(m)} <small>Lv. ${m.level}</small></h3>${m===firstPartner(c)?'<div class="first-label">'+ico('Heart',15)+'First partner</div>':''}${m.met?`<div class="caught-at">${ico('Ball',17)}<span>${m.met.guardian?'Joined':m.met.ball?'Caught in '+(m.met.ball==='Ultra Ball'?'an ':'a ')+esc(m.met.ball):'Met'} at ${m.met.tower?'Battle Tower · Floor '+m.met.tower:esc(landmarks[m.met.place]?.name||battlefields[m.met.map].name)} · Day ${m.met.day} · Lv. ${m.met.level}</span></div>`:''}</div></div>
   <div class="detail-box"><nav class="tabs">${tabs.map(([k,t])=>k==='training'&&points?textButton('profile:'+k,t,k===tab?'active':'',points+' training choice'+(points>1?'s':'')+' available','data-notice'):btn('profile:'+k,t,k===tab?'active':'')).join('')}</nav><div class="detail-info">${body}${storage}</div></div></div>`
  const ops=!edit?btn('back','Back','secondary'):active?
   (fit(m)&&c.order[0]!==i?btn('lead',ico('ArrowUp',16)+'Lead','secondary'):'')+
   btn('store','Move to storage','secondary',null,disabled(c.order.length===1))+
   btn('swap','Switch position','gold',null,disabled(c.order.length===1)):
   btn('deployMember',ico('Users',17)+(c.order.length===6?'Swap into party':'Add to party'),'gold')
  const back=this.partnerCard?'trainerReturn':this.profileOrigin?.back||'team:'+this.boxTab
  const caption=(active?'Party':'PC Storage')+' · Lv. '+m.level+(!fit(m)?' · Fainted':'')
  this.dialog('profile',m.nickname||s.name,text,{back,width:1060,label:caption,cls:'profile-dialog',foot:ops})
  if(this.profileOrigin){
   bindProfile(this)
   const panel=this.modal.querySelector('.dialog-body')
   if(scrolled)panel.scrollTop=panel.querySelector('.detail-box').getBoundingClientRect().top-panel.getBoundingClientRect().top-offset
   if(step)this.modal.querySelector('[data-act="browse:'+step+'"]').focus({preventScroll:true})
  }
  this.showViewer(m.id,m.luminous)
 },
 swapMenu(){
  const c=this.c,i=this.monIndex
  const m=c.box[i],slot=c.order.indexOf(i),name=m.nickname||species[m.id].name
  const source=(slot<0?'PC Storage':'Party '+pad(slot+1))+' · '+species[m.id].name
  this.dialog('swap',slot<0?'Make room for '+name:'Switch '+name+' with…',`<div class="team-grid swap-grid">${c.order.map((v,k)=>v===i?'':btn('replace:'+k,artFace(c.box[v],48)+'<b>'+pad(k+1)+' · '+title(c.box[v])+(!fit(c.box[v])?'<small>Fainted</small>':'')+'</b>','location')).join('')}</div>`,{back:'profile:bio',label:source,cls:'swap-dialog',width:700})
 },
 moveSlot(i){
  const m=this.c.box[this.monIndex]
  if(!m||!this.home||this.c.league||!worldOpen(this.c)||!Number.isInteger(i)||i<0||i>=4||i>m.moves.length)return
  this.oldSlot=i;this.nextMove=null
  const current=!m.moves[i]?'': '<div class="current-move">'+label('Current move')+'<div class="move-row">'+smallMove(m.moves[i])+'</div></div>'
  const choices=getLearn(m).filter(k=>!m.moves.includes(k)).map(k=>{
   const tags=[coverageMove(species[m.id],moves[k])?'Coverage':'',altersStats(moves[k])?'Stat change':''].filter(Boolean)
   return btn('teach:'+k,smallMove(k,tags.length?'<em>'+tags.join(' · ')+'</em>':''),'move-row')
  }).join('')
  this.dialog('moveSlot',m.moves[i]?'Replace '+m.moves[i]:'Use empty slot',current+label('Select a move to compare')+(choices||'<p>Level up to learn more moves.</p>'),{back:'profile:moves',label:learnerName(this.c,this.monIndex)+' · Move '+(i+1)+' of 4',width:670,cls:'teach-dialog'})
 },

 canGrow(i){
  return !this.home&&this.b?.end==='win'&&!!this.b.reward?.growth?.some(g=>g.index===i)&&this.c.order.includes(i)
 },
 rewardTraining(i){
  if(!this.canGrow(i))return
  const m=this.c.box[i]
  this.monIndex=i
  this.dialog('rewardTraining',m.nickname||species[m.id].name,training(m,true),{
   width:558,back:'result',label:'Lv. '+m.level+' · Stat training',cls:'reward-training',
   foot:btn('result','Done','gold')})
 },
 previewEvolution(index,path,back){
  const m=this.c.box[index],e=m&&species[m.id].evolutions[path]
  const next=e&&evolutionPlan(m,e,this.c)
  if(!next)return
  this.monIndex=index
  this.evolutionChoice={path,index,id:m.id,back}
  const cost=e[1]!=='Item'?'':m.held===e[2]?' It uses the held '+e[2]+'.':' It uses one '+e[2]+' from your bag.'
  const notice='<div id="evolution-cost" class="evo-note evo-cost">'+ico('Info',17)+'<span><b>Evolution is permanent.</b>'+esc(cost)+'</span></div>'
  this.dialog('evolutionPreview','Evolve into '+species[next.id].name+'?',evolutionPreview(this.c,m,next),{
   label:'Evolution · '+(m.nickname?m.nickname+' · ':'')+'Level '+m.level,width:675,back,cls:'evo-dialog',
   foot:notice+btn(back,'Cancel','secondary')+btn('evolveYes:'+path,ico('Sparkles',17)+'Evolve','gold',null,'aria-describedby="evolution-cost"')
  })
 },
 confirmEvolution(path){
  const p=this.evolutionChoice,c=this.c
  if(!p||this.page!=='evolutionPreview'||p.path!==path||this.monIndex!==p.index)return
  if(p.back==='result'?!this.canGrow(p.index):!this.home)return
  const m=c.box[p.index]
  if(!m||m.id!==p.id)return
  const slot=Number(this.modal.querySelector('[data-opt="Evolution move"]')?.value??-1)
  if(!evolve(m,species[p.id].evolutions[path],c,slot))return
  this.evolutionChoice=null
  const earned=!completeDex(c)
  const name=species[p.id].name
  const from=m.nickname&&m.nickname!==name?m.nickname+' the '+name:name
  registerEvolution(c,m.id);record(c,from+' evolved into '+species[m.id].name+'.')
  this.save();this.audio.fx('evolve')
  const dest=p.back==='result'?'result':p.back.startsWith('bagTargets:')?'bagView:Stones':'profile:bio'
  this.afterDiploma=dest
  this.dialog('evolution',from+' evolved into '+species[m.id].name+'!',`<div class="evo-reveal">${view(m.id)}</div>`,
   {width:570,lock:true,label:'Evolution',foot:(earned&&completeDex(c)?btn('diploma',ico('Trophy',16)+' Pokédex complete','secondary'):'')+btn(dest,'Continue','gold')})
  this.showViewer(m.id,m.luminous,p.id)
 },
 canEquipReward(i,k){
  const m=this.c.box[i]
  return !this.home&&this.b?.end==='win'&&!!m&&!!this.b.reward?.growth?.some(g=>g.index===i&&moveAwards(m,g).options.includes(k))
 },
 compareMove(k,slot){
  const m=this.c.box[this.monIndex]
  const awarded=this.canEquipReward(this.monIndex,k)
  if(!this.home&&!awarded||!m||!Number.isInteger(slot)||slot<0||slot>=4||slot>m.moves.length||m.moves.includes(k)||!getLearn(m).includes(k))return
  this.oldSlot=slot;this.nextMove=k;this.moveLearner=m
  const back=awarded?'result':'moveSlot:'+slot
  this.dialog('moveCompare','Learn '+k+'?',reviewMoves(m,k,slot),{width:745,cls:'compare-moves',back,
   label:learnerName(this.c,this.monIndex)+' · Four moves',
   foot:btn(back,'Cancel','secondary')+btn('confirmTeach',ico('Repeat2',16)+(m.moves[slot]?'Replace '+esc(m.moves[slot]):'Add '+esc(k)),'gold')})
 },
 inventory(tab='Supplies',shop=false){
  this.itemTab=tab;this.shopOpen=shop;this.cart=null
  const c=this.c
  if(['world','menu','cityLesson','leagueDesk'].includes(this.page))this.invBack=this.page==='cityLesson'?'world':this.page
  if(this.page==='brief')this.invBack='returnBrief'
  const tabs=Object.keys(bagTabs)
  const nav=`<nav class="tabs">${tabs.map(t=>btn((shop?'shop:':'bagView:')+t,t==='Stones'?'Evolution':t,t===tab?'active':'')).join('')}</nav>`
  const groups=Object.entries(bagTabs[tab])
  const list=groups.flatMap(([label,names])=>names.filter(k=>shop||c.bag[k]).map((k,i)=>({k,heading:i?'':label})))
  const rows=list.map(({k,heading})=>{
   const cost=price(c,k),sell=sellPrice(k)
   const use=medicine(k)||stone(k)
   const available=disabled(!capacity(c,k,shop))
   const act=shop&&!forSale(k)?'<span class="gift-only">Gift only</span>':shop?btn('quantity:'+k,'Qty','mini pick-count','Choose quantity of '+k,available)+
    btn('buy:'+k,ico('Coins',15)+' '+cost+' ₽','mini one-price','Buy one '+k+' for '+cost+' ₽',available):this.home?
    (use?btn('bagTargets:use:'+k,'Use','mini use-item','Use '+k):'')+
    (gear[k]?btn('bagTargets:give:'+k,'Give','mini use-item','Give '+k):'')+
    (k==='Master Ball'||!whereabouts(c).center?'':btn('sell:'+k,'Sell · '+sell+' ₽','mini sell-item','Sell '+k,available)):''
   const match=stone(k)?c.order.map(i=>c.box[i]).filter(m=>stoneFor(m,k)>=0):[]
   const summary=shop&&k==='Premier Ball'?'Get one free for every 10 of the same ball bought in one order. Same catch chance as a Poké Ball.':stone(k)?match.length?'Ready in your party · '+match.map(title).join(', '):'No one in your party can use this '+(k==='Linking Cord'?'cord':'stone')+'.':esc(items[k][0])
   return (heading?'<h3 class="item-section">'+heading+'</h3>':'')+`<div class="item-row">${itemIcon(k,48)}<div><b>${k} <span>×${c.bag[k]||0}</span></b><small>${summary}</small></div><aside>${act}</aside></div>`
  }).join('')
  const note=shop?(list.some(({k})=>discount(c,k))?'Your discounts are included. ':'')+'Tap a price to buy one or Qty to choose how many.'+
    (tab==='Supplies'?' Get a free Premier Ball for every 10 of the same ball in one order.':tab==='Held items'?' Give a Berry to a Pokémon from the Bag. It can eat it once during battle.':tab==='Battle items'?' These single-use items cost one action in battle.':''):
   tab==='Battle items'?'Use these from the Bag in battle. Each costs one action. Switching clears vitamin boosts unless you use Baton Pass.':
   !this.home?'You can use supplies in battle. Change held items between battles.':
   tab==='Stones'?'Use an item to preview evolution, or give it to a Pokémon to hold.':tab==='Held items'?'Each Pokémon can hold one item. The previous item returns to the Bag.':'Use medicine here or in battle. Poké Balls and Ethers are used in battle.'
  this.dialog('inventory',shop?'Poké Mart':'Bag',nav+'<p class="note">'+note+'</p>'+(rows||'<p class="empty">None in your bag. Visit the Poké Mart in any town.</p>'),{cls:'bag-panel',back:this.invBack||'world',label:shop?'Buy supplies':'Items',width:735,foot:cash(c)+(this.home&&whereabouts(c).center&&!c.league?btn(shop?'bagView:'+tab:'shop:'+tab,shop?'View bag':'Shop','secondary'):'')+btn('back','Done','gold')})
 },
 bagTargets(mode,k,box=false){
  if(!this.home||!this.c.bag[k]||!items[k])return
  const c=this.c,key='bagTargets:'+mode+':'+k
  this.itemTarget={mode,k,box}
  const list=box?c.box.map((m,i)=>i).filter(i=>!c.order.includes(i)):c.order
  const choices=list.map(i=>({m:c.box[i],i,p:itemPlan(c,i,k,mode)})).filter(x=>x.p)
  if(box)choices.sort((a,b)=>Number(!!a.p.reason)-Number(!!b.p.reason))
  const nav=`<nav class="tabs">${btn(key,'Party',box?'':'active')}${btn(key+':box','Storage',box?'active':'')}</nav>`
  const help=itemIcon(k,36)+' '+(mode==='give'?esc(items[k][0])+' Choose a holder.':stone(k)?'Choose a Pokémon to preview its evolution.':'Choose a Pokémon to treat. This uses one '+k+'.')
  const listBody=choices.map(({m,i,p})=>btn('bagApply:'+i,artFace(m,48)+`<div><b>${title(m)} <small>Lv. ${m.level}</small></b>
   <small>${esc(p.reason||p.summary)}${p.returned?' · Return '+esc(p.returned)+' to Bag':''}</small></div>`+
   (p.reason?'':ico('ChevronRight',18)),'recipient',null,disabled(!!p.reason))).join('')
  const back='bagView:'+tabFor(k)
  this.dialog('bagTarget',k,nav+'<p>'+help+'</p><div class="recipients">'+(listBody||'<p>No Pokémon here.</p>')+'</div>',{back,width:590,label:'Bag · '+c.bag[k]+' left',foot:btn(back,'Cancel','secondary')})
 },
 dex(){
  if(!['dex','dexEntry','dexAreas','dexHabitats','diploma'].includes(this.page)){this.dexArea='all';this.dexBack=this.page==='world'?'world':this.page==='trainer'?'trainerReturn':'menu';this.searchTerm='';this.searchType='All types';this.filter='All';this.dexTop=0}
  const c=this.c
  this.dialog('dex','Pokédex',`<div class="dex-controls"><label>${ico('Search',18)}<input type="search" data-opt="dexSearch" placeholder="Name, number, move or ability" aria-label="Find a Pokémon" value="${esc(this.searchTerm)}"></label>${select('dexType',['All types',...types],this.searchType)}${select('dexStatus',['All','Caught','Seen','Missing','Local','Tracking','Owned','Evolved','Missing evolutions','Party & PC','Shiny'],this.filter)}</div><div id="dex-area"></div><div id="dexgrid"></div>`,{back:this.dexBack,width:1060,label:c.caught.length+' caught · '+c.seen.length+' seen · '+ids.length+' species',cls:'dex-list'})
  this.dexGrid()
  this.modal.querySelector('.dialog-body').scrollTop=this.dexTop
 },
 dexGrid(){
  const d=dexIndex(this.c)
  this.matches=matchingSpecies(this,d)
  this.modal.querySelector('#dex-area').innerHTML=areaBar(this,d)
  this.modal.querySelector('#dexgrid').innerHTML=dexCards(this,d)
 },
 entry(id,tab='stats',shiny=this.filter==='Shiny'&&['dex','dexEntry'].includes(this.page)&&this.c.box.some(m=>m.id===id&&m.luminous)){
  if(this.page==='dex'){this.dexTop=this.modal.querySelector('.dialog-body').scrollTop;this.entryBack='dex'}
  else if(this.page==='world'){this.entryBack='world';this.matches=ids}
  else if(this.page==='brief'){this.entryBack='returnBrief';this.matches=ids}
  else if(this.page==='profile'){this.entryBack='profile:'+this.profileTab;this.matches=ids}
  const c=this.c,s=species[id],pool=this.matches?.length>1&&this.matches.includes(id)?this.matches:ids
  const prev=pool[(pool.indexOf(id)+pool.length-1)%pool.length],next=pool[(pool.indexOf(id)+1)%pool.length]
  this.entryId=id;this.dexTab=tab
  const body=`<div class="profile-layout guide-layout">
   <div>${gallery(id,shiny)}<div class="mon-caption">
    ${typesOf(id)}<h3>${s.genus} Pokémon</h3>
    <div class="dex-measures"><span><small>Height</small>${s.height.toFixed(1)} m</span><span><small>Weight</small>${s.weight.toFixed(1)} kg</span>
    <span><small>Movement</small>${walk[s.mode]}</span></div>${ownerLink(c,id)}<div class="dex-marks">${[['Seen',c.seen.includes(id)],['Caught',c.caught.includes(id)],['Owned',c.box.some(m=>m.id===id)],['Evolved',c.evolved?.includes(id)]].map(([name,done])=>'<span class="'+(done?'on':'off')+'">'+(done?'✓ ':'– ')+name+'</span>').join('')}</div></div></div>
   <div class="detail-box">${dexTabs(s,tab)}<div class="dex-info">${dexPanel(this,s,tab)}</div></div></div>`
  this.dialog('dexEntry',s.name,body,{width:1060,back:this.entryBack||'dex',cls:'profile-dialog dex-entry',label:dexno(id)+' · '+worth(s)+' · '+(c.caught.includes(id)?'Caught':c.seen.includes(id)?'Seen':'Undiscovered'),foot:btn('entry:'+prev,ico('ChevronLeft',16)+species[prev].name,'secondary')+btn('oakMon',ico('BookMarked',17)+'<span>Call Oak</span>','mini oak-dex','Ask Oak about '+s.name)+btn('entry:'+next,species[next].name+arrow,'secondary')})
  this.showViewer(id,shiny)
 },
 searchInput(el){
  if(el.dataset.opt==='cart')return updateOrder(this,el)
  if(el.dataset.opt==='pcSearch'&&this.page==='team'){this.pc.query=el.value;this.pcGrid()}
  if(el.dataset.opt==='dexSearch'){this.searchTerm=el.value;this.dexTop=0;this.dexGrid();this.modal.querySelector('.dialog-body').scrollTop=0}
 },
 partyChange(el){
  const k=el.dataset.opt
  if(k==='PC compare'&&this.page==='comparePartners'){
   const main=this.modal.querySelector('.dialog-body')
   main.innerHTML=partnerComparison(this.c,this.monIndex,+el.value,select)
   main.querySelector('[data-opt="PC compare"]')?.focus({preventScroll:true})
  }
  if(k==='motion')this.viewer?.play(el.value)
  if(['PC type','PC filter','Sort PC'].includes(k)&&this.page==='team'){
   this.pc[{'PC type':'type','PC filter':'filter','Sort PC':'sort'}[k]]=el.value;this.pcGrid()
  }
  if(k==='Move category'&&this.page==='dexEntry'){
   const panel=this.modal.querySelector('.dex-info')
   panel.innerHTML=dexPanel(this,species[this.entryId],'moves',el.value)
   panel.scrollTop=0
  }
  if(k==='Evolution move'&&this.page==='evolutionPreview'){
   const m=this.c.box[this.monIndex]
   this.modal.querySelector('.outgoing-move').innerHTML=!m.moves[+el.value]?'':smallMove(m.moves[+el.value],'<em>Replacing</em>')
  }
  if(['dexType','dexStatus'].includes(k)){
   this[k==='dexType'?'searchType':'filter']=el.value
   if(k==='dexStatus'&&['Local','Tracking'].includes(el.value))this.dexArea='all'
   this.dexTop=0;this.dexGrid();this.modal.querySelector('.dialog-body').scrollTop=0
  }
 },
 teamAction(cmd,args){
  const [a]=args,i=+a,c=this.c,index=this.monIndex,m=c.box[index]
  if(collectionAction(this,cmd,a)||marketAction(this,cmd,a))return true
  const show=(tab=this.profileTab)=>{this.save();this.profile(index,tab)}
  switch(cmd){
   case 'learnTM':if(this.page==='profile'&&this.home&&teachTM(c,index,a)){show('moves');this.toast('Learned '+a+'. Choose an equipped move to swap it in.')}break
   case 'team':this.showTeam(a);break
   case 'pcPage':if(this.page==='team'&&this.boxTab==='box'&&Number.isInteger(i)){
    this.pc.page=i;this.pcTop=0;this.pcGrid(false)
   }break
   case 'pcReset':if(this.page==='team'){
    this.pc=boxDefaults();this.pcTop=0;this.showTeam('box')
   }break
   case 'favorite':if(this.page==='profile'&&m){
    if(m.favorite)delete m.favorite
    else m.favorite=true
    this.save()
    const holder=this.modal.querySelector('.individual-name')
    holder.querySelector('.favorite').outerHTML=favoriteButton(m)
    holder.querySelector('.favorite').focus({preventScroll:true})
    const tools=this.modal.querySelector('#pc-actions')
    if(tools)tools.innerHTML=pcActions(c,index)
    refreshProfileBar(this)
    this.toast(m.favorite?'Added to favorites.':'Removed from favorites.')
   }break
   case 'comparePartners':{
    if(!m||this.page!=='profile')break
    const body=partnerComparison(c,index,null,select)
    if(body)this.dialog('comparePartners','Compare '+species[m.id].name,body,{back:'profile:bio',width:565,label:'PC Storage · Current stats'})
    break
   }
   case 'releasePartner':{
    if(this.page!=='profile'||!this.home||this.resume||releaseBlock(c,index))break
    this.releaseSelection=m
    const name=m.nickname||species[m.id].name
    this.dialog('releasePartner','Release '+name+'?',
     '<div class="release-choice">'+artFace(m,76)+'<b>'+esc(name)+' · '+species[m.id].name+' · Lv. '+m.level+'</b><small>'+esc(m.nature)+' · '+m.bond+' friendship</small></div>'+
     '<p>This permanently removes this partner from your PC. Your other '+species[m.id].name+' and your Pokédex record stay with you.'+(m.held?' Your '+esc(m.held)+' returns to the Bag.':'')+'</p>',
     {width:440,back:'profile:bio',label:'PC Storage · #'+(index+1),foot:btn('profile:bio','Keep','gold')+btn('releaseYes:'+index,'Release permanently','secondary pc-release')})
    break
   }
   case 'releaseYes':{
    if(!this.home||this.resume||this.page!=='releasePartner'||i!==index||!releaseDuplicate(c,index,this.releaseSelection))break
    this.releaseSelection=null
    record(c,'Released '+species[m.id].name+' from PC Storage.')
    this.monIndex=undefined;this.save();this.showTeam('box')
    const savedCard=afterRelease(c,index)
    this.toast(species[m.id].name+' returned to the wild.'+(savedCard?'':' Storage full. Trainer Card changes are kept in this tab only.'))
    break
   }
   case 'browse':{
    const origin=this.profileOrigin
    if(!origin||this.page!=='profile'||!m||!['previous','next'].includes(a))break
    const to=profileRange(c,index,origin.tab==='box'?this.pc:null,origin.slot)[a]
    if(to!=null)this.profile(to,this.profileTab,a)
    break
   }
   case 'detail':this.profile(i);break
   case 'profile':this.profile(index,a);break
   case 'dex':this.dex();break
   case 'inspectDex':{
    const v=this.b&&unit(this.b,i)
    if(this.page!=='inspect'||!v)break
    this.entryBack='inspect:'+v.uid+(this.previous==='ordersReturn'?':orders':this.previous==='foeReturn'?':opponent':'');this.matches=ids
    this.entry(v.id,'stats',!!v.luminous);break
   }
   case 'entry':this.entry(i,this.page==='dexEntry'?this.dexTab:'stats',this.page==='profile'&&m?.id===i?!!m.luminous:undefined);break
   case 'entryMoves':this.entry(i,'moves');break
   case 'dexTab':{
    if(this.page!=='dexEntry')break
    const s=species[this.entryId],panel=this.modal.querySelector('.dex-info')
    this.dexTab=a
    this.modal.querySelector('.detail-box nav').outerHTML=dexTabs(s,a)
    panel.innerHTML=dexPanel(this,s,a);panel.scrollTop=0
    break
   }
   case 'pinTrail':{
    if(this.page!=='dexEntry'||this.entryId!==i||!pinTrail(c,i))break
    if(this.home&&this.preview?.expedition)this.preview.expedition=expedition(c)
    const hunt=activeHunt(this)
    if(hunt){
     syncBattleTrail(c,hunt.b,hunt.ctx.expedition)
     if(hunt===this){
      this.auto=false;clearTimeout(this.autoTimer)
      for(const actor of this.stage.models.values())this.stage.hp(actor)
     }
    }
    this.modal.querySelector('#trail-box').innerHTML=trailBox(c,i,this)
    this.save()
    this.toast(hunt?trackingNote(this):c.trail?'Habitats marked on the atlas.':'Tracking stopped. Your clues are saved.',hunt?4200:2200)
    break
   }
   case 'newTraining':if(this.page==='result')this.rewardTraining(i);break
   case 'newEvolution':if(this.page==='result'&&this.canGrow(i))this.previewEvolution(i,+args[1],'result');break
   case 'evolveYes':this.confirmEvolution(i);break
   case 'newMove':{
    if(this.page==='result'&&this.canEquipReward(i,args[1])){
     this.monIndex=i
     this.compareMove(args[1],this.c.box[i].moves.length%4)
    }
    break
   }
   case 'newDex':case 'newName':{
    if(this.page!=='result'||!broughtHome(this,i)||!c.box[i])break
    const partner=c.box[i]
    if(cmd==='newDex'){
     this.matches=ids;this.entryBack='result';this.entry(partner.id,'stats',!!partner.luminous)
    }else{
     this.dialog('catchName','Nickname for '+species[partner.id].name+'?',`<input maxlength="15" id="nickname" aria-label="Nickname" placeholder="${species[partner.id].name}" value="${esc(partner.nickname)}">`,{width:435,back:'result',foot:btn('result','Cancel','secondary')+btn('catchName:'+i,'Save name','gold')})
    }
    break
   }
   case 'catchName':{
    if(this.page!=='catchName'||!broughtHome(this,i)||!c.box[i])break
    c.box[i].nickname=this.modal.querySelector('#nickname').value.replace(/[<>]/g,'').trim().slice(0,15)
    this.save();this.results();break
   }
   case 'bagView':this.inventory(a);break
   case 'shop':if(this.home&&whereabouts(c).center&&!c.league)this.inventory(a,true);break
   case 'palettePreview':{
    if(this.page!=='dexEntry'||this.previewId!==this.entryId)break
    const shiny=!this.previewShiny
    this.modal.querySelector('.figure').outerHTML=gallery(this.entryId,shiny)
    this.showViewer(this.entryId,shiny);break
   }
   case 'clip':{
    if(a==='motion'){this.viewer?.play(this.modal.querySelector('[data-opt=motion]').value);break}
    if(a==='cry'){
     this.playCry(this.previewId);this.viewer?.play('cast')
    }else this.viewer.play(a)
    break
   }
   default:{
    if(this.page==='rewardTraining'&&this.canGrow(index)){
     if(cmd==='learn'&&Number.isInteger(i)&&skillPoints(m)>0&&Math.floor(i/2)===m.skills.length)m.skills.push(i)
     else if(cmd==='resetTalents')m.skills=[]
     else break
     const top=this.modal.querySelector('.dialog-body').scrollTop
     this.save();this.rewardTraining(index)
     this.modal.querySelector('.dialog-body').scrollTop=top
     break
    }
    if(c.league||!this.home&&!(this.page==='moveCompare'&&['compareSlot','confirmTeach'].includes(cmd)&&this.canEquipReward(index,this.nextMove)))return false
    switch(cmd){
     case 'bagTargets':this.bagTargets(a,args[1],args[2]==='box');break
     case 'bagApply':{
      if(this.page!=='bagTarget'||!this.itemTarget)break
      const {mode,k,box}=this.itemTarget,plan=itemPlan(c,i,k,mode)
      if(!plan||plan.reason||c.order.includes(i)===box)break
      if(plan.path!=null){
       this.monIndex=i
       this.teamAction('evolve',[String(plan.path)])
      }else if(applyItemPlan(c,i,k,mode)){
       this.save();this.inventory(tabFor(k))
       if(mode!=='give')this.audio.fx('heal')
       this.toast(partnerName(c.box[i])+' · '+(mode==='give'?'Now holding '+k:plan.summary))
      }
      break
     }
     case 'lead':if(a!=null||this.page!=='profile'||!c.order.includes(index)||!fit(m))return false
      c.order=[index,...c.order.filter(j=>j!==index)];show();break
     case 'store':if(this.page==='profile'&&c.order.includes(index)&&c.order.length>1){c.order=c.order.filter(j=>j!==index);this.save();this.showTeam()}break
     case 'deployMember':if(this.page!=='profile'||!m||c.order.includes(index))break
      if(c.order.length>=6)this.swapMenu()
      else if(!c.order.includes(index)){c.order.push(index);this.save();this.showTeam()}break
     case 'swap':this.swapMenu();break
     case 'replace':{
      if(this.page!=='swap'||!m||!Number.isInteger(i)||i<0||i>=c.order.length)break
      const prev=c.order.indexOf(index)
      if(prev>=0)c.order[prev]=c.order[i]
      c.order[i]=index;this.save();this.showTeam();break
     }
     case 'rename':this.dialog('name','Choose a nickname',`<input maxlength="15" id="nickname" aria-label="Nickname" placeholder="${species[m.id].name}" value="${esc(m.nickname)}">`,{width:435,back:'profile:bio',foot:btn('nameSave','Save name','gold')});break
     case 'nameSave':m.nickname=this.modal.querySelector('#nickname').value.replace(/[<>]/g,'').trim().slice(0,15);show('bio');break
     case 'equip':if((!a||gear[a]&&c.bag[a])&&a!==m.held){
      if(m.held)add(c,m.held)
      if(a)add(c,a,-1)
      m.held=a;show()
     }break
     case 'learn':if(Number.isInteger(i)&&skillPoints(m)>0&&Math.floor(i/2)===m.skills.length){
      const top=this.modal.querySelector('.detail-info').scrollTop
      m.skills.push(i);show();this.modal.querySelector('.detail-info').scrollTop=top
     }break
     case 'resetTalents':m.skills=[];show();break
     case 'moveSlot':this.moveSlot(i);break
     case 'teach':if(this.page==='moveSlot')this.compareMove(a,this.oldSlot);break
     case 'compareSlot':if(this.page==='moveCompare')this.compareMove(this.nextMove,i);break
     case 'confirmTeach':{
      const k=this.nextMove,slot=this.oldSlot
      if(this.page!=='moveCompare'||!m||m!==this.moveLearner||!Number.isInteger(slot)||slot<0||slot>=4||slot>m.moves.length||!getLearn(m).includes(k)||m.moves.includes(k))break
      m.moves[slot]=k;this.nextMove=null;this.moveLearner=null
      if(this.home)show('moves')
      else{this.save();this.results()}
      this.toast(learnerName(c,index)+' learned '+k+'!')
      break
     }
     case 'evolve':{
      const e=m&&species[m.id].evolutions[i]
      if(!e||!['bagTarget','profile'].includes(this.page))break
      const back=this.page==='bagTarget'?'bagTargets:use:'+e[2]+(this.itemTarget.box?':box':''):'profile:'+this.profileTab
      this.previewEvolution(index,i,back)
      break
     }
     default:return false
    }
   }
  }
  return true
 }
}

const clipNames={idle:'Idle',run:'Move',melee:'Strike',cast:'Cast',hit:'Hit',victory:'Cheer',rest:'Relax',faint:'Faint'}
function motionPicker(clips){
 const list=Object.keys(clipNames).filter(k=>clips.includes(k))
 return ib('clip:spin','Rotate3D','Toggle rotation')+ib('clip:reset','Focus','Reset view')+
  select('motion',list,list.includes('melee')?'melee':'idle',list.map(k=>clipNames[k]))+
  btn('clip:motion','Play','mini','Play selected animation')+ib('clip:cry','Volume2','Play cry')
}
function gallery(id,shiny=false){
 const choose=hasVariants(id)?'<small class="variant-lock" tabindex="0" data-tip="Variants are reserved for future hats." aria-description="Reserved for future hats">'+ico('Lock',13)+'Variants locked</small>':'<small>Standard form</small>'
 const toggle=btn('palettePreview',ico('Sparkles',16)+'Shiny','mini'+(shiny?' active':''),'Preview the shiny palette','aria-pressed="'+shiny+'"')
 return `<div class="figure gallery" style="--t:${color(species[id].types[0])}">
  <div class="gallery-select">${choose}${toggle}</div>
  <div class="viewer"><span class="spinner"></span></div><div class="viewer-controls">${motionPicker(battleMotions)}</div>
 </div>`
}

