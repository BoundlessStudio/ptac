import {artFace,esc,ico,btn,label} from '../icons.js'
import {ids,species,derive,maxLevel} from '../roster.js'
import {moves} from '../rules.js'
import {statKeys,statNames,trainingTypes,trainingOptions} from '../training.js'
import {companion,rental,loaners,legalMoves,legalPartner,prepared,requireRule} from './design.js'
import {natures,itemNames} from './tables.js'
import {band,grid,button,sheet,group,note,boxOptions,monName,range,pick,toggle,section,put,intro} from './shell.js'

export function keepDraft(app){
 const c=app.club.draft
 put(app,b=>{b.draft=c})
}
const views={
 team:['Defenders','The first partners start on the field under AI control.'],
 allies:['Supplied team','Anyone accepting the challenge plays with this lineup.'],
 visit:['My team','This battle uses copies at full HP. Your journey stays unchanged.']
}
const subject=(s,side)=>side==='visit'?s.open.card:s.draft
const lineup=(s,side)=>side==='visit'?s.chosen:s.draft[side]
const update=(app,side,team)=>{
 if(side==='visit'){app.club.chosen=team;return}
 app.club.draft[side]=team;keepDraft(app)
}
const back=side=>side==='visit'?'prepare':'edit:teams'
export function partnerLine(m,index,active,n=45){
 const stats=derive(m)
 return `<div class="cl-partner">${artFace(m,n)}<span>${label((index<active?'Start ':'Reserve ')+(index+1)+'  ·  Lv. '+m.level)}
 <b>${esc(monName(m))}</b><small>${esc(m.moves.join(' · '))}</small>
 <small>${stats.max} HP  ·  ${stats.speed} Speed  ·  ${esc(m.nature)}${m.held?'  ·  '+esc(m.held):''}</small></span></div>`
}
export function orderPanel(app,side,keep=false){
 const s=app.club,c=subject(s,side),row=lineup(s,side)
 const [title,hint]=views[side]
 const partners=prepared(c,row).map((m,i)=>section(partnerLine(m,i,c.active)+
  band(button('mon:'+side+':'+i,'Edit','Pencil')+
   button('partner:'+side+':up:'+i,'Up','ArrowUp','secondary',!i)+button('partner:'+side+':down:'+i,'Down','ArrowDown','secondary',i===row.length-1)+
   button('partner:'+side+':remove:'+i,'Remove','MinusCircle','secondary',row.length===1)))).join('')
 const actions=button('partner:'+side+':party','Use my party','Users')+button('partner:'+side+':loan','Preset rentals','Ball')
 const shown=Math.min(c.active,row.length)
 sheet(app,'team',title,intro(shown+' active · '+(row.length-shown)+' reserves',hint)+
  band(actions)+grid(partners)+note(c.levels+' · '+c.items+'. Order sets starting positions. Edits apply only to this challenge.'),{
   eyebrow:c.name,back:back(side),keep,width:900,foot:button('mon:'+side+':'+row.length,'Add Pokémon','PlusCircle','secondary',row.length>=6)+button(back(side),'Done','Check','gold')})
}
export function changePartner(app,side,action,pos){
 const row=lineup(app.club,side).slice(),i=+pos
 if(action==='party')update(app,side,app.club.owner.order.map(i=>companion(app.club.owner.box[i])))
 else if(action==='loan')update(app,side,loaners())
 else{
  requireRule(row[i])
  if(action==='remove'&&row.length>1)row.splice(i,1)
  else{
   const j=action==='up'?i-1:i+1
   if(!row[j])return
   ;[row[i],row[j]]=[row[j],row[i]]
  }
  update(app,side,row)
 }
 orderPanel(app,side,true)
}
export function openPartner(app,side,index){
 const row=lineup(app.club,side)
 requireRule(row&&index<=row.length&&index>=0&&index<6)
 app.club.mon={side,index,work:structuredClone(row[index]||rental(25))}
 partnerEditor(app)
}
function training(m){
 const types=species[m.id].types
 const labels=trainingTypes(types),options=trainingOptions(types)
 return Array.from({length:Math.min(4,Math.floor(m.level/4),m.skills.length+1)},(_,i)=>{
  const pair=[i*2,i*2+1]
  const names=pair.map((n,j)=>labels[j]+' · '+options[n].map(o=>o.name+' +'+o.value).join(', '))
  return pick('mon:skill:'+i,'Training '+(i+1),['',...pair],m.skills[i]??'',['Untrained',...names])
 }).join('')
}
function partnerEditor(app,keep=false){
 const {side,index,work:m}=app.club.mon
 const s=app.club,c=subject(s,side),effective=prepared(c,[m])[0],stats=derive(effective)
 const [slots,labels]=boxOptions(s.owner)
 const source=grid((slots.length?pick('mon:party','Copy a Pokémon',['',...slots],'',['Party or PC…',...labels]):'')+
  pick('mon:id','Rental species',ids,m.id,ids.map(id=>'#'+String(id).padStart(3,'0')+' · '+species[id].name)))
 const learn=legalMoves(m)
 const options=range(0,3).map(i=>{
  const allowed=learn.filter(k=>!m.moves.includes(k)||m.moves[i]===k)
  const descriptions=allowed.map(k=>k+' · '+moves[k].type)
  return pick('mon:move:'+i,'Move '+(i+1),['',...allowed],m.moves[i]??'',['Empty',...descriptions])
 }).join('')
 const statsUI=grid(statKeys.map((k,i)=>pick('mon:iv:'+i,statNames[i]+' · '+stats[k],[0,1,2,3],m.iv[i])).join(''),3)
 const equipment=grid(pick('mon:level','Original level',range(1,maxLevel),m.level)+pick('mon:nature','Nature',natures,m.nature)+
  pick('mon:held','Held item',itemNames,m.held,itemNames.map(k=>k||'None'))+pick('mon:bond','Friendship',range(0,100),m.bond))
 const rule=c.levels+' · '+c.items+'. The preview applies these rules. Changing original level resets moves and limits training.'
 sheet(app,'mon',monName(m),section(partnerLine(effective,index,c.active,66)+note(rule))+source+
  toggle('mon:luminous','Shiny appearance',m.luminous)+group('Four moves',grid(options))+group('Partner details',equipment)+
  group('Individual stats',statsUI)+group('Training',training(m)?grid(training(m)):note('Training starts at level 4.')),
  {keep,back:'team:'+side,width:770,eyebrow:views[side][0]+' · Slot '+(index+1),
   foot:button('team:'+side,'Cancel')+button('savePartner','Use '+species[m.id].name,'Check','gold')})
}
export function monChanged(app,k,i,v){
 const edit=app.club.mon,m=edit.work
 switch(k){
  case 'id':edit.work=rental(+v,m.level);break
  case 'party':if(v!=='')edit.work=companion(app.club.owner.box[+v]);break
  case 'level':{
   m.level=+v
   m.skills=m.skills.slice(0,Math.floor(m.level/4))
   m.moves=rental(m.id,m.level).moves
   break
  }
  case 'iv':m.iv[+i]=+v;break
  case 'skill':if(v==='')m.skills=m.skills.slice(0,+i);else m.skills[+i]=+v;break
  case 'move':m.moves[+i]=v;m.moves=m.moves.filter(Boolean);break
  case 'bond':m.bond=+v;break
  case 'luminous':case 'nature':case 'held':m[k]=v;break
 }
 partnerEditor(app,true)
}
export function usePartner(app){
 const {side,index,work:m}=app.club.mon
 requireRule(legalPartner(m),'Choose at least one move, with legal training for this level.')
 const row=lineup(app.club,side).slice()
 row[index]=m
 update(app,side,row)
 orderPanel(app,side)
}
export const editTeamLink=(side,c,title)=>btn('club:team:'+side,
 '<span>'+label(title)+'<strong>'+c[side].length+' Pokémon · '+Math.min(c.active,c[side].length)+' active</strong>'+
 '<span class="cl-faces">'+c[side].map(m=>artFace(m,40)).join('')+'</span></span>'+ico('ChevronRight',18),'cl-team-link')
export const nextPartner=(app,action,arg,i,j)=>{
 if(action==='team')return orderPanel(app,arg)
 if(action==='partner')return changePartner(app,arg,i,j)
 if(action==='mon')return openPartner(app,arg,+i)
 return usePartner(app)
}
