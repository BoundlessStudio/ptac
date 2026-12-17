import {artFace,btn,esc,ico,label,weatherIcon} from './icons.js'
import {badge,smallMove} from './ui.js'
import {derive,health,species} from './roster.js'
import {statKeys,statNames} from './training.js'
import {fieldGear,items,moves,natures,natureText} from './rules.js'
import {fieldSize,goalTitle} from './combat.js'
import {towerDraft,pickRental,towerFee,towerCost,towerLevel,towerPurse,towerStage,swapTower,rentalsFor,offersFor,recruitTower,
 suppliesAt,takeSupply,towerEquip,campHeal,canKeep,campaignPartner,claimTower,activeTower} from './tower.js'

const name=m=>species[m.id].name
const title=m=>(m.luminous?'✦ ':'')+name(m)
const origin=m=>m.floor?'Floor '+m.floor:'Rental'
const mark=selected=>'aria-pressed="'+selected+'"'
const types=m=>species[m.id].types.map(t=>badge(t)).join('')
const bar=m=>{
 const max=derive(m).max,hp=health(m,max)
 return `<span class="tw-health"><i><i style="width:${hp/max*100}%;background:var(--${hp<=max/4?'red':hp<=max/2?'gold':'green'})"></i></i>${hp?hp+' / '+max+' HP':'Fainted'}</span>`
}
const moveList=m=>'<div class="tw-move-list">'+m.moves.map(k=>'<span>'+badge(moves[k].type,true)+esc(k)+'</span>').join('')+'</div>'
function details(m){
 const stats=derive(m)
 return `<div class="tw-hero">${artFace(m,72)}<div><h3>${title(m)} · Lv. ${m.level}</h3><div>${types(m)}</div>
  <small>${m.nature} · ${natureText[natures.indexOf(m.nature)]}${m.held?' · '+m.held:''}</small></div></div>
 <div class="custom-info">
 <div class="switch-stats">${statKeys.map((k,i)=>'<span>'+statNames[i]+' <b>'+stats[k]+'</b></span>').join('')}</div>
 ${m.held?'<small>'+fieldGear[m.held][0]+'</small>':''}
 <div class="four-moves">${m.moves.map((k,i)=>'<div class="move-row"><b>'+(i+1)+'</b>'+smallMove(k)+'</div>').join('')}</div></div>`
}
const line=(icon,text)=>'<div class="tw-note">'+ico(icon,18)+'<span>'+text+'</span></div>'
const chosen=enabled=>enabled?'':'disabled'
const pane=(app,page,heading,body,options)=>app.dialog(page,heading,body,{
 label:'Battle Tower',width:818,lock:true,...options,cls:'tower-room '+page
})
const back=()=>btn('twBack','Back','secondary')
function choiceCard(m,cmd,stats,selected,caption,disabled=false){
 const action=btn(cmd,`${artFace(m,58)}<span><b>${title(m)}</b><span class="tw-types">${types(m)}</span><small>${caption}</small></span>
  <i>${selected?ico('Check',16):''}</i>`,'tw-choose',title(m)+' · '+caption,mark(selected)+(disabled?' disabled':''))
 return `<article class="tw-card${selected?' is-picked':''}">${action}${stats?btn(stats,ico('NotebookTabs',15)+'Moves & stats','tw-link','Moves and stats for '+title(m)):''}</article>`
}
function draft(app,r){
 const fee=towerFee(app.c),count=r.squad.length,canPay=app.c.coins>=fee
 const cards=rentalsFor(r).map((m,i)=>{
  const pick=r.squad.findIndex(v=>v.slot===i)
  return choiceCard(m,'twPick:'+i,'twStats:rent:'+i,pick!==-1,pick===-1?'Lv. '+towerLevel+' · '+m.nature:'Pick '+(pick+1)+' · Lv. '+towerLevel)
 }).join('')
 const summary=fee?fee+' ₽ to enter · '+app.c.coins+' ₽ in wallet':'First attempt free'
 const price=fee?'Entry is '+fee+' ₽. Clear floor 4 for a full refund.':'Play free this time. Later runs cost '+towerCost+' ₽, refunded on clearing floor 4.'
 const prompt=canPay?price+' Recruit one rival after each win or skip.':'Entry is '+fee+' ₽. You need '+(fee-app.c.coins)+' ₽ more to enter. Earn money in the campaign or tournament.'
 pane(app,'towerDraft','Choose two rentals',line('Castle',prompt)+'<div class="tw-grid">'+cards+'</div>'+
  line('Trophy','Clear all 12 floors to keep one recruit or earn '+towerPurse+' ₽. Rentals and guardians stay here.'),
  {label:'Battle Tower · '+summary,lock:false,back:'twCancel',foot:'<strong class="tw-count" role="status">'+count+' / 2 selected</strong>'+
   btn('twReview','Review team'+ico('ArrowRight',16),'gold','',chosen(canPay&&count===2))})
}
function member(m,i,start,picked,gear,pack){
 const ready=!!m.condition,action=!ready?'Fainted':picked?'Cancel':start?'Swap':'Deploy'
 const medicine=ready?pack.Potion+pack['Full Restore']:pack.Revive
 const button=btn('twSwap:'+i,`${artFace(m,48)}<span class="tw-name"><b>${title(m)}</b>${bar(m)}<small>${origin(m)}${m.held?' · '+m.held:''}</small></span>
  <span class="tw-switch">${action}</span>`,'tw-main',action+' · '+title(m)+' · Slot '+(i+1),mark(picked)+(ready?'':' disabled'))
 return `<article class="tw-card tw-member${picked?' is-picked':''}${ready?'':' fainted'}" data-team-slot="${i}">
  ${button}<div class="tw-tools">
  ${btn('twStats:team:'+i,'Moves & stats','tw-link','Moves and stats for '+title(m))}
  ${gear?btn('twKit:'+i,'Gear','tw-link','Held items for '+title(m)):''}
  ${m.condition<1?btn('twHeal:'+i,medicine?ready?'Heal':'Revive':ready?'No heals':'No Revives','tw-link tw-heal','Medicine for '+title(m),chosen(medicine)):''}
  </div></article>`
}
function enemyPortraits(q,size){
 return q.foes.map((id,j)=>`<span title="${species[id].name}">${artFace(id,size)}${j===0&&q.edict?ico('Crown',16):''}</span>`).join('')
}
function prep(app,r){
 const q=towerStage(r),preview=r.phase==='preview',fee=towerFee(app.c)
 const live=r.squad.filter(m=>m.condition>0),starters=live.slice(0,fieldSize(q.level))
 const supply=Object.entries(r.pack).filter(([,v])=>v).map(([k,v])=>k+' ×'+v).concat(r.locker)
 const rows=start=>r.squad.map((m,i)=>starters.includes(m)===start?member(m,i,start,app.swapping===i,r.locker.length||m.held,r.pack):'').join('')
 const track=Array.from({length:r.limit},(_,i)=>`<i class="${i===r.n?'current':i<r.n?'passed':''}">${(i+1)%4===0?ico('Crown',15):i+1}</i>`).join('')
 const hint=app.swapping==null?'Select two Pokémon to swap their positions.':'Swap '+title(r.squad[app.swapping])+' with another Pokémon, or tap again to cancel.'
 const foe=enemyPortraits(q,39)
 const goal=q.edict?'Defeat '+species[q.foes[0]].name:goalTitle({...q,wild:false})
 const reserveHint=r.squad.length<3?'Recruit a third starter after a win. Further recruits can switch in from reserve.':'Your first three healthy Pokémon start. Additional recruits can switch in from reserve.'
 const bottom=preview?btn('twRedraft','Change picks','secondary'):btn('twQuit','End run','secondary')
 const go=preview&&fee?'Battle · '+fee+' ₽':'Battle'
 const selected=r.squad[app.swapping]
 const foot=selected?`<div class="tw-pending" role="status">${artFace(selected,36)}<span><b>${title(selected)}</b><small>${origin(selected)} · Pick a partner</small></span></div>`+
  btn('twCancelSwap','Cancel swap','secondary'):bottom+btn('startRound',ico('Swords',17)+go,'gold','',chosen(live.length&&(!preview||app.c.coins>=fee)))
 pane(app,'run',q.title,`<div class="tw-track" aria-label="Floor ${r.n+1} of 12">${track}</div>
  <div class="tw-floor"><div><h3>${goal}</h3><small>${ico(weatherIcon[q.weather],15)} ${q.weather} · ${q.difficulty} · Rivals Lv. ${q.level}</small></div>
   <div class="tw-foes">${foe}</div>${btn('matchups','Type matchups','mini','',chosen(live.length))}</div>
  <div class="tw-line"><h3>Starting Pokémon</h3><small>Lv. ${towerLevel} · ${starters.length} on field</small></div>
  <div class="tw-grid tw-starts">${rows(true)}</div>
  <div class="tw-line"><h3>Reserves</h3><small>${r.squad.length} / 6 in team</small></div>
  ${r.squad.length>starters.length?'<div class="tw-grid tw-bench">'+rows(false)+'</div>':'<p class="tw-empty">'+reserveHint+'</p>'}
  <div class="tw-hint" role="status">${ico('ArrowLeftRight',16)} ${hint}</div>
  ${line('Backpack','<b>Tower bag</b> · '+(supply.join(' · ')||'Empty'))}
  ${preview?'<p class="tw-rule">HP carries over. Choose supplies on floors 3, 6 and 9. Everyone recovers half their max HP on floor 8.</p>':''}`,
  {label:'Battle Tower · '+(q.edict?'Guardian challenge':preview?fee?'Refund on clearing floor 4':'Free entry':'Team preparation'),foot})
}
function scouting(r){
 if(r.n===r.limit)return ''
 const next=towerStage(r)
 const foes=enemyPortraits(next,33)
 return `<div class="tw-scout"><div><b>Next · Floor ${r.n+1} · ${next.weather}</b>
  <small>${next.foes.map(id=>species[id].name).join(' · ')}</small></div><div class="tw-foes">${foes}</div></div>`
}
function opportunity(app,r){
 const full=r.squad.length===6,offers=offersFor(r),candidate=offers.find(m=>m.slot===r.choice)
 const helper=full?'Your team is full. Choose a rival, then compare before replacing anyone.':'Choose one rival at full HP. Your other Pokémon keep their current HP.'
 const note=towerStage(r,r.n-1).edict?'Guardians stay in the Tower. Their teammates can join you.':'Only recruits still on your final team can join the campaign.'
 const cards=offers.map(m=>choiceCard(m,'twSelect:'+m.slot,'twStats:offer:'+m.slot,m===candidate,'Lv. '+m.level+' · '+health(m)+' HP')).join('')
 const final=r.n===12
 pane(app,'towerRecruit',final?'One last recruit':'Recruit a rival',
  line('Users',helper)+'<div class="tw-grid tw-offers">'+cards+'</div>'+line('Info',final?'A final recruit can be your prize. Guardians stay here.':note)+scouting(r),
  {label:'Battle Tower · Floor '+r.n+' cleared',foot:btn('twSkip','Skip','secondary')+
   btn(full?'twCompare':'twTake',full?'Compare team':'Recruit'+(candidate?' '+name(candidate):''),'gold','',chosen(candidate))})
}
function compare(app,r,candidate){
 const chosenIndex=r.replace,other=r.squad[chosenIndex]
 const left=derive(candidate),right=other&&derive(other)
 const cards=r.squad.map((m,i)=>btn('twTarget:'+i,artFace(m,36)+`<span><b>${title(m)}</b><small>${origin(m)} · ${m.condition?health(m)+' HP':'Fainted'}</small></span>`,
  'tw-option',title(m)+' · Slot '+(i+1)+' · '+origin(m),mark(chosenIndex===i))).join('')
 const heading=m=>m?`<div class="tw-vs-title">${artFace(m,42)}<span><b>${title(m)}</b><small>${m.nature} · Lv. ${m.level}</small></span></div>`:'<div class="tw-vs-title">Pick a teammate</div>'
 const score=(a,b)=>'<b class="'+(b&&a>b?'better':'')+'">'+(a??'–')+'</b>'
 const stats=statKeys.map((k,i)=>score(left[k],right?.[k])+'<small>'+statNames[i]+'</small>'+score(right?.[k],left[k])).join('')
 const more=(m,src)=>btn('twStats:'+src,moveList(m)+'<span class="tw-more">'+ico('NotebookTabs',15)+'Move details</span>','tw-read','View moves and stats for '+title(m))
 const status=!other?'Choose the exact teammate to replace.':(other.held?other.held+' returns to your Tower bag. ':'')+
  (other.floor?'A replaced recruit can’t be your final prize.':'This rental will leave your team.')
 pane(app,'towerCompare','Who will leave the team?',`<div class="tw-grid tw-options">${cards}</div>
  <div class="tw-versus"><div>${label('Incoming')+heading(candidate)}</div><div>${label('Leaving')+heading(other)}</div></div>
  <div class="tw-values">${stats}</div>
  <div class="tw-versus">${more(candidate,'offer:'+candidate.slot)}${other?more(other,'team:'+chosenIndex):''}</div>
  <div class="tw-hint" role="status">${status}</div>`,
  {label:'Battle Tower · Team full',back:'twBack',lock:false,foot:btn('twSkip','Skip','secondary')+
   btn('twReplace',other?'Replace '+name(other):'Replace','gold','',chosen(other))})
}
const iconFor=item=>({'Focus Sash':'Shield','Leftovers':'HeartPulse','Revive':'Gem','Shell Bell':'Sparkles'})[item]||'Leaf'
function supply(app,r){
 const list=suppliesAt(r)
 const cards=list.map((item,i)=>btn('twSupply:'+i,ico(iconFor(item),34)+'<b>'+item+'</b><small>'+(item==='Revive'?'Medicine':'Held item')+
  '</small><span>'+(fieldGear[item]||items[item])[0]+'</span>','tw-gift',item,mark(r.choice===i))).join('')
 pane(app,'towerSupply','Choose one supply',`<div class="tw-grid">${cards}</div>${line('Backpack','Tower use only. Equip held items with Gear on your team, or use Revive on a fainted Pokémon.')}`,
 {label:'Battle Tower · Floor '+r.n+' supply stop',foot:btn('twCollect','Take '+(list[r.choice]||'item'),'gold','',chosen(list[r.choice]))})
}
function prize(app,r){
 const cash=r.choice===-1,room=app.c.box.length<5000
 const options=r.squad.map((m,i)=>{
  if(!canKeep(r,m))return ''
  const preview=campaignPartner(app.c,r,i)
  return choiceCard(preview,'twPrize:'+i,'twStats:prize:'+i,r.choice===i,origin(m)+' · Lv. '+preview.level,!room)
 }).join('')
 const money=btn('twPrize:-1',ico('Coins',26)+'<span><b>'+towerPurse+' ₽</b><small>Add to campaign wallet</small></span>'+ico(cash?'CircleCheck':'ChevronRight',20),'tw-money','Take '+towerPurse+' ₽',mark(cash))
 const note=!options?'No eligible recruits remain. Starting rentals and guardians stay in the Tower.':!room?'PC Storage is full. Take the cash prize instead.':
 'Pick one recruit or the cash. Recruits join at your party’s average level with their nature and individual stats. Tower gear and training stay here.'
 pane(app,'towerPrize','Choose your prize',line('Trophy',note)+money+(options?'<div class="tw-grid">'+options+'</div>':''),
 {label:'Battle Tower · 12 / 12 cleared',foot:btn('twReviewPrize','Review prize'+ico('ArrowRight',16),'gold','',chosen(cash||room&&canKeep(r,r.squad[r.choice])))})
}
function reviewPrize(app,r){
 const cash=r.choice===-1,m=campaignPartner(app.c,r,r.choice)
 if(!cash&&!m)return
 const text=cash?'Add '+towerPurse+' ₽ to your wallet? No Pokémon will join you.':title(m)+' will join '+(app.c.order.length<6?'your party':'PC Storage')+' at Lv. '+m.level+'. You won’t receive the '+towerPurse+' ₽ prize.'
 pane(app,'towerReview','Confirm your prize',line('Trophy',text)+(m?details(m):''),
 {width:624,label:'Battle Tower · One reward',back:'twBack',lock:false,foot:back()+btn('twClaim',cash?'Take '+towerPurse+' ₽':'Keep '+name(m),'gold')})
}
function medicine(app,r,index){
 const m=r.squad[index],list=m.condition===0?['Revive']:['Potion','Full Restore']
 const options=list.map(k=>btn('twTreat:'+index+':'+k,ico(iconFor(k),21)+'<span><b>'+k+' ×'+r.pack[k]+'</b><small>'+items[k][0]+'</small></span>','tw-option',k,chosen(r.pack[k]))).join('')
 pane(app,'towerMedicine',title(m),bar(m)+'<div class="tw-list">'+options+'</div>',
 {width:440,label:'Battle Tower · Medicine',lock:false,back:'twBack',foot:back()})
}
function equipment(app,r,index){
 const m=r.squad[index]
 const options=r.locker.map((k,i)=>btn('twEquip:'+index+':'+i,ico(iconFor(k),22)+'<span><b>'+k+'</b><small>'+fieldGear[k][0]+'</small></span>','tw-option','Equip '+k,chosen(k!==m.held))).join('')
 const current=m.held?'<strong>'+m.held+'</strong> · '+fieldGear[m.held][0]:'No held item'
 pane(app,'towerGear',title(m),line('Package',current)+'<div class="tw-list">'+options+'</div>',
 {width:480,label:'Battle Tower · Held items',lock:false,back:'twBack',foot:(m.held?btn('twEquip:'+index+':-1','Remove item','secondary'):'')+back()})
}
function brief(app,r,source,i){
 const m=source==='rent'?rentalsFor(r)[i]:source==='offer'?offersFor(r).find(v=>v.slot===i):source==='prize'?campaignPartner(app.c,r,i):r.squad[i]
 if(!m)return
 pane(app,'towerProfile',title(m),details(m),{width:612,lock:false,back:'twBack',label:source==='prize'?'Campaign preview':'Battle Tower · '+origin(m),foot:back()})
}
export const towerScreens={
 openDraft(saved){
  this.run=towerDraft(this.c)
  this.drafting=true;this.swapping=null;this.towerTop=0
  if(saved){
   this.modesBack=this.home?'world':'menu'
   for(const i of saved.picks)pickRental(this.run,i)
   if(saved.preview)this.run.phase='preview'
  }
  this.roundScreen();this.save()
 },
 towerResetNotice(){
  pane(this,'towerReset','End your old Tower run?',
   line('Castle','The new Battle Tower starts with two rentals. Your old team can’t continue. Leave the Tower or restart with a new draft. Your first attempt is free.')+
   '<p class="tw-rule">Both choices keep your campaign, money, items and best floor. Go back to the title to leave your save unchanged.</p>',
   {width:526,lock:false,back:'returnTitle',foot:btn('twResume','Leave Tower','secondary')+btn('twRestart','Restart free','gold')})
 },
 towerScreen(){
  const r=this.run
  if(r.phase==='draft')draft(this,r)
  else if(['ready','preview'].includes(r.phase))prep(this,r)
  else if(r.phase==='recruit'){
   const candidate=offersFor(r).find(m=>m.slot===r.choice)
   if(candidate&&r.comparing&&r.squad.length===6)compare(this,r,candidate)
   else opportunity(this,r)
  }else if(r.phase==='supply')supply(this,r)
  else if(r.phase==='prize')prize(this,r)
  else if(r.phase==='claimed')pane(this,'towerWon','Tower champion',line('Trophy',esc(this.b.reward.text)),{width:510,
   label:'Battle Tower · Prize received',foot:btn('finishMode','Return to campaign','gold')})
 },
 async towerAction(cmd,args){
  const [a,b]=args,i=Number(a),j=Number(b),p=this.page,r=this.run
  if(this.towerReset&&p==='towerReset'&&['twRestart','twResume'].includes(cmd)){
   this.towerReset=false
   if(cmd==='twRestart'){
    this.modesBack=this.home?'world':'menu'
    this.openDraft()
   }else{this.save();this.close()}
   return
  }
  if(r?.kind!=='tower'||!(this.drafting||r===this.b?.reward?.next&&activeTower(this.c,r)))return
  const top=this.modal.querySelector('.dialog-body')?.scrollTop||0
  const refresh=(scroll=0)=>{
   this.roundScreen()
   this.modal.querySelector('.dialog-body').scrollTop=scroll
   this.save()
  }
  const selected=index=>{r.choice=index;refresh(top)}
  const advance=()=>{
   this.swapping=null;this.towerTop=0;refresh()
  }
  if(cmd==='twBack'){
   if(p==='towerCompare'){delete r.replace;delete r.comparing;refresh();return}
   if(['towerQuit','towerProfile','towerMedicine','towerGear','towerReview'].includes(p))refresh(this.towerTop)
   return
  }
  if(cmd==='twStats'&&['towerDraft','run','towerRecruit','towerCompare','towerPrize'].includes(p)){
   this.towerTop=top;brief(this,r,a,j);return
  }
  if(p==='towerDraft'&&this.drafting){
   if(cmd==='twPick'){
    if(pickRental(r,i))refresh(top)
    else this.toast('Choose a selected rental to free a spot.')
   }else if(cmd==='twCancel'){
    this.drafting=false;this.run=null;this.save();this.modes()
   }else if(cmd==='twReview'&&r.squad.length===2&&this.c.coins>=towerFee(this.c)){
    r.phase='preview';refresh()
   }
  }else if(p==='run'&&['preview','ready'].includes(r.phase)){
   const m=r.squad[i]
   if(cmd==='twRedraft'&&this.drafting){r.phase='draft';this.swapping=null;refresh()}
   if(cmd==='twCancelSwap'){this.swapping=null;refresh(top)}
   if(cmd==='twSwap'&&m?.condition){
    if(this.swapping==null)this.swapping=i
    else{
     const first=this.swapping
     if(swapTower(r,first,i))this.toast(title(m)+' and '+title(r.squad[i])+' swapped places.')
     this.swapping=null
    }
    refresh(top)
    this.modal.querySelector('[data-act="twSwap:'+i+'"]')?.focus({preventScroll:true})
   }
   if(cmd==='twHeal'&&m?.condition<1){this.towerTop=top;medicine(this,r,i)}
   if(cmd==='twKit'&&m){this.towerTop=top;equipment(this,r,i)}
   if(cmd==='twQuit'&&!this.drafting){
    this.towerTop=top
    pane(this,'towerQuit','End your Tower run?',line('LogOut','Your Tower team and supplies will be lost.'+(r.attempt>1&&r.n<4?' The entry fee won’t be refunded.':'')),
      {width:478,lock:false,back:'twBack',foot:btn('twLeave','End run','secondary')+btn('twBack','Keep playing','gold')})
   }
  }else if(p==='towerQuit'&&cmd==='twLeave')await this.finishMode()
  else if(p==='towerMedicine'&&cmd==='twTreat'&&campHeal(r,i,b))refresh(this.towerTop)
  else if(p==='towerGear'&&cmd==='twEquip'&&towerEquip(r,i,j))refresh(this.towerTop)
  else if(p==='towerRecruit'&&cmd==='twSelect'&&offersFor(r).some(m=>m.slot===i))selected(i)
  else if(p==='towerRecruit'&&cmd==='twTake'&&recruitTower(r,r.choice))advance()
  else if(p==='towerRecruit'&&cmd==='twCompare'&&r.squad.length===6&&offersFor(r).some(m=>m.slot===r.choice)){
   r.comparing=true;refresh()
  }else if(p==='towerCompare'&&cmd==='twTarget'&&r.squad[i]){r.replace=i;refresh(top)}
  else if(p==='towerCompare'&&cmd==='twReplace'&&recruitTower(r,r.choice,r.replace))advance()
  else if(['towerCompare','towerRecruit'].includes(p)&&cmd==='twSkip'&&recruitTower(r,-1))advance()
  else if(p==='towerSupply'&&cmd==='twSupply'&&suppliesAt(r)[i])selected(i)
  else if(p==='towerSupply'&&cmd==='twCollect'&&takeSupply(r,r.choice))advance()
  else if(p==='towerPrize'&&cmd==='twPrize'&&(i===-1||canKeep(r,r.squad[i])))selected(i)
  else if(p==='towerPrize'&&cmd==='twReviewPrize'){this.towerTop=top;reviewPrize(this,r)}
  else if(p==='towerReview'&&cmd==='twClaim'){
   const text=claimTower(this.c,r,r.choice)
   if(!text)return
   this.b.reward.text=text
   advance()
  }
 }
}
